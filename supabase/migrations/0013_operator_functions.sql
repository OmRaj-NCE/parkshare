-- ============================================================
-- ParkShare Migration 0013: operator helpers and staff access
-- ============================================================

-- 1. Helper: the operator this user owns or is staff for
create or replace function public.user_operator_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select id from public.operators where owner_id = auth.uid() limit 1),
    (select operator_id from public.operator_staff where user_id = auth.uid() limit 1)
  );
$$;

grant execute on function public.user_operator_id() to authenticated;

-- 2. Helper: can this user verify a booking?
--    True if the user is the host of the space, OR is operator staff
--    for the operator that owns the space.
create or replace function public.can_verify_booking(p_booking_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.bookings b
    join public.parking_spaces ps on ps.id = b.parking_space_id
    where b.id = p_booking_id
      and (
        ps.host_id = auth.uid()
        or exists (
          select 1
          from public.operators o
          join public.operator_staff os on os.operator_id = o.id
          where o.owner_id = ps.host_id
            and os.user_id = auth.uid()
        )
      )
  );
$$;

grant execute on function public.can_verify_booking(uuid) to authenticated;

-- 3. Replace verify_booking_code to use can_verify_booking
create or replace function public.verify_booking_code(
  p_booking_id uuid,
  p_purpose text,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_session_id uuid;
  v_code_hash text;
  v_expires_at timestamptz;
  v_attempt_count integer;
  v_max_attempts integer;
  v_provided_hash text;
  v_next_status text;
  v_verified_by text;
begin
  if not public.can_verify_booking(p_booking_id) then
    raise exception 'Not authorized to verify this booking';
  end if;

  select status into v_status from public.bookings where id = p_booking_id;
  if v_status is null then
    raise exception 'Booking not found';
  end if;

  select id, code_hash, expires_at, attempt_count, max_attempts
  into v_session_id, v_code_hash, v_expires_at, v_attempt_count, v_max_attempts
  from public.otp_sessions
  where booking_id = p_booking_id
    and purpose = p_purpose
    and used_at is null
  limit 1;

  if v_session_id is null then
    raise exception 'No active code exists. Ask the customer to regenerate it.';
  end if;
  if v_expires_at < now() then
    raise exception 'The code has expired';
  end if;
  if v_attempt_count >= v_max_attempts then
    raise exception 'Too many failed attempts. Ask the customer to regenerate the code.';
  end if;

  v_provided_hash := encode(digest(p_booking_id::text || ':' || p_code || ':' || p_purpose, 'sha256'), 'hex');

  if v_provided_hash <> v_code_hash then
    update public.otp_sessions set attempt_count = attempt_count + 1 where id = v_session_id;
    raise exception 'Incorrect code';
  end if;

  v_next_status := case when p_purpose = 'entry' then 'checked_in' else 'completed' end;

  if p_purpose = 'entry' and v_status <> 'confirmed' then
    raise exception 'Booking is not in confirmed status';
  end if;
  if p_purpose = 'exit' and v_status <> 'checked_in' then
    raise exception 'Booking is not checked in';
  end if;

  select case
    when exists (
      select 1 from public.bookings b
      join public.parking_spaces ps on ps.id = b.parking_space_id
      where b.id = p_booking_id and ps.host_id = auth.uid()
    ) then 'host'
    else 'operator_staff'
  end into v_verified_by;

  update public.otp_sessions set used_at = now() where id = v_session_id and used_at is null;
  update public.bookings set status = v_next_status where id = p_booking_id and status = v_status;

  insert into public.booking_events (booking_id, event_type, actor_id, metadata)
  values (
    p_booking_id,
    case when p_purpose = 'entry' then 'checked_in' else 'checked_out' end,
    auth.uid(),
    jsonb_build_object('verified_by', v_verified_by)
  );

  return jsonb_build_object('success', true, 'next_status', v_next_status, 'verified_by', v_verified_by);
end;
$$;

grant execute on function public.verify_booking_code(uuid, text, text) to authenticated;

-- 4. RLS: operator staff can view their operator's facilities
create policy "facilities_operator_staff_select"
on public.facilities
for select
to authenticated
using (operator_id = public.user_operator_id());

-- 5. RLS: operator staff can view slots of their operator's facilities
create policy "facility_slots_operator_staff_select"
on public.facility_slots
for select
to authenticated
using (exists (
  select 1 from public.facilities f
  where f.id = facility_id
    and f.operator_id = public.user_operator_id()
));

-- 6. RLS: operator staff can view bookings on spaces owned by their operator
create policy "bookings_operator_staff_select"
on public.bookings
for select
to authenticated
using (exists (
  select 1 from public.parking_spaces ps
  join public.operators o on o.owner_id = ps.host_id
  where ps.id = bookings.parking_space_id
    and o.id = public.user_operator_id()
));