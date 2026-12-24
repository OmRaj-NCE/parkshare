-- ============================================================
-- ParkShare Migration 0011: OTP generation and verification
-- ============================================================

-- 1. Customer generates a code for their booking
create or replace function public.generate_booking_code(
  p_booking_id uuid,
  p_purpose text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_status text;
  v_start_at timestamptz;
  v_end_at timestamptz;
  v_expiry_minutes integer;
  v_expires_at timestamptz;
  v_base_time timestamptz;
  v_code text;
  v_code_hash text;
begin
  select customer_id, status, start_at, end_at
  into v_customer_id, v_status, v_start_at, v_end_at
  from public.bookings
  where id = p_booking_id;

  if v_customer_id is null then
    raise exception 'Booking not found';
  end if;
  if v_customer_id <> auth.uid() then
    raise exception 'Not your booking';
  end if;

  if p_purpose = 'entry' and v_status <> 'confirmed' then
    raise exception 'Entry code is available only for confirmed bookings';
  end if;
  if p_purpose = 'exit' and v_status <> 'checked_in' then
    raise exception 'Exit code is available only after check-in';
  end if;

  select coalesce((select value::text::integer from public.platform_settings
                   where key = 'otp_expiry_minutes'), 30)
  into v_expiry_minutes;

  if p_purpose = 'entry' then
    v_base_time := v_start_at;
  else
    v_base_time := v_end_at;
  end if;

  v_expires_at := v_base_time + (v_expiry_minutes || ' minutes')::interval;

  if v_expires_at < now() then
    raise exception 'The code window has expired for this booking';
  end if;

  -- Invalidate existing active code
  update public.otp_sessions
  set used_at = now()
  where booking_id = p_booking_id
    and purpose = p_purpose
    and used_at is null;

  -- Generate 6-digit code (server-side; the caller gets the plain code)
  v_code := lpad((floor(random() * 1000000))::text, 6, '0');
  v_code_hash := encode(digest(p_booking_id::text || ':' || v_code || ':' || p_purpose, 'sha256'), 'hex');

  insert into public.otp_sessions (
    booking_id, purpose, code_hash, expires_at, max_attempts
  ) values (
    p_booking_id, p_purpose, v_code_hash, v_expires_at, 5
  );

  return jsonb_build_object('code', v_code, 'expires_at', v_expires_at);
end;
$$;

grant execute on function public.generate_booking_code(uuid, text) to authenticated;

-- 2. Host verifies a code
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
  v_host_id uuid;
  v_status text;
  v_session_id uuid;
  v_code_hash text;
  v_expires_at timestamptz;
  v_attempt_count integer;
  v_max_attempts integer;
  v_provided_hash text;
  v_next_status text;
begin
  -- Authorization: caller must be the host of the booking's parking space
  select ps.host_id, b.status
  into v_host_id, v_status
  from public.bookings b
  join public.parking_spaces ps on ps.id = b.parking_space_id
  where b.id = p_booking_id;

  if v_host_id is null then
    raise exception 'Booking not found';
  end if;
  if v_host_id <> auth.uid() then
    raise exception 'Not authorized to verify this booking';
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
    update public.otp_sessions
    set attempt_count = attempt_count + 1
    where id = v_session_id;
    raise exception 'Incorrect code';
  end if;

  v_next_status := case when p_purpose = 'entry' then 'checked_in' else 'completed' end;

  -- Validate transition
  if p_purpose = 'entry' and v_status <> 'confirmed' then
    raise exception 'Booking is not in confirmed status';
  end if;
  if p_purpose = 'exit' and v_status <> 'checked_in' then
    raise exception 'Booking is not checked in';
  end if;

  update public.otp_sessions
  set used_at = now()
  where id = v_session_id
    and used_at is null;

  update public.bookings
  set status = v_next_status
  where id = p_booking_id
    and status = v_status;

  insert into public.booking_events (booking_id, event_type, actor_id, metadata)
  values (
    p_booking_id,
    case when p_purpose = 'entry' then 'checked_in' else 'checked_out' end,
    auth.uid(),
    jsonb_build_object('verified_by', 'host')
  );

  return jsonb_build_object('success', true, 'next_status', v_next_status);
end;
$$;

grant execute on function public.verify_booking_code(uuid, text, text) to authenticated;