-- ============================================================
-- ParkShare Migration 0012: dispute functions and policies
-- ============================================================

-- 1. Update record_test_refund to allow admin
create or replace function public.record_test_refund(
  p_booking_id uuid,
  p_amount numeric,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_payment_id uuid;
begin
  if not exists (
    select 1 from public.bookings b
    left join public.parking_spaces ps on ps.id = b.parking_space_id
    where b.id = p_booking_id
      and (
        b.customer_id = auth.uid()
        or ps.host_id = auth.uid()
        or exists (
          select 1 from public.user_roles
          where user_id = auth.uid() and role = 'admin'
        )
      )
  ) then
    raise exception 'Not authorized to record refund for this booking';
  end if;

  select id into existing_payment_id
  from public.payments
  where booking_id = p_booking_id
    and status = 'success'
  order by created_at desc
  limit 1;

  if existing_payment_id is not null then
    update public.payments
    set status = 'refunded'
    where id = existing_payment_id;
  else
    insert into public.payments (
      booking_id, amount, currency, status, gateway,
      idempotency_key, failure_reason
    ) values (
      p_booking_id, p_amount, 'INR', 'refunded', 'simulated',
      'refund-' || p_booking_id::text || '-' || extract(epoch from now())::text,
      p_reason
    );
  end if;
end;
$$;

grant execute on function public.record_test_refund(uuid, numeric, text) to authenticated;

-- 2. Customer can view any dispute on their own booking
--    (covers host-raised disputes on the customer's booking)
create policy "disputes_customer_view_own_booking"
on public.disputes
for select
to authenticated
using (
  exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and b.customer_id = auth.uid()
  )
);

-- 3. open_dispute: customer or host opens a dispute
create or replace function public.open_dispute(
  p_booking_id uuid,
  p_dispute_type text,
  p_description text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dispute_id uuid;
  v_booking_status text;
  v_customer_id uuid;
  v_host_id uuid;
begin
  select b.customer_id, ps.host_id, b.status
  into v_customer_id, v_host_id, v_booking_status
  from public.bookings b
  join public.parking_spaces ps on ps.id = b.parking_space_id
  where b.id = p_booking_id;

  if v_customer_id is null then
    raise exception 'Booking not found';
  end if;

  if auth.uid() <> v_customer_id and auth.uid() <> v_host_id then
    raise exception 'Not authorized to open a dispute for this booking';
  end if;

  if v_booking_status not in ('confirmed', 'checked_in', 'completed', 'disputed') then
    raise exception 'Booking status % does not allow disputes', v_booking_status;
  end if;

  if exists (
    select 1 from public.disputes
    where booking_id = p_booking_id
      and status in ('open', 'under_review')
  ) then
    raise exception 'An open dispute already exists for this booking';
  end if;

  if p_dispute_type not in ('damage', 'overstay', 'payment', 'access', 'other') then
    raise exception 'Invalid dispute type';
  end if;

  if p_description is null or length(trim(p_description)) < 10 then
    raise exception 'Description must be at least 10 characters';
  end if;

  insert into public.disputes (
    booking_id, raised_by, dispute_type, description, status
  ) values (
    p_booking_id, auth.uid(), p_dispute_type, p_description, 'open'
  )
  returning id into v_dispute_id;

  if v_booking_status in ('confirmed', 'checked_in') then
    update public.bookings set status = 'disputed' where id = p_booking_id;
  end if;

  insert into public.booking_events (booking_id, event_type, actor_id, metadata)
  values (
    p_booking_id, 'disputed', auth.uid(),
    jsonb_build_object(
      'dispute_id', v_dispute_id,
      'dispute_type', p_dispute_type,
      'booking_status_before', v_booking_status
    )
  );

  return v_dispute_id;
end;
$$;

grant execute on function public.open_dispute(uuid, text, text) to authenticated;

-- 4. resolve_dispute: admin resolves or rejects a dispute
create or replace function public.resolve_dispute(
  p_dispute_id uuid,
  p_outcome text,
  p_resolution_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking_id uuid;
  v_booking_status text;
  v_dispute_status text;
  v_booking_value numeric;
  v_next_booking_status text;
  v_next_dispute_status text;
  v_existing_payment_id uuid;
begin
  if not exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Admin access required';
  end if;

  select booking_id, status
  into v_booking_id, v_dispute_status
  from public.disputes
  where id = p_dispute_id;

  if v_booking_id is null then
    raise exception 'Dispute not found';
  end if;

  if v_dispute_status not in ('open', 'under_review') then
    raise exception 'Dispute is already resolved or rejected';
  end if;

  if p_outcome not in ('refund_customer', 'release_to_host', 'reject_dispute') then
    raise exception 'Invalid outcome: %', p_outcome;
  end if;

  select status, booking_value
  into v_booking_status, v_booking_value
  from public.bookings
  where id = v_booking_id;

  if p_outcome = 'refund_customer' then
    v_next_dispute_status := 'resolved';
    v_next_booking_status := case when v_booking_status = 'disputed' then 'cancelled' else v_booking_status end;

    select id into v_existing_payment_id
    from public.payments
    where booking_id = v_booking_id and status = 'success'
    order by created_at desc limit 1;

    if v_existing_payment_id is not null then
      update public.payments
      set status = 'refunded', failure_reason = 'dispute_resolved'
      where id = v_existing_payment_id;
    else
      insert into public.payments (
        booking_id, amount, currency, status, gateway,
        idempotency_key, failure_reason
      ) values (
        v_booking_id, v_booking_value, 'INR', 'refunded', 'simulated',
        'dispute-refund-' || p_dispute_id::text || '-' || extract(epoch from now())::text,
        'dispute_resolved'
      );
    end if;

  else
    v_next_dispute_status := case when p_outcome = 'reject_dispute' then 'rejected' else 'resolved' end;
    v_next_booking_status := case when v_booking_status = 'disputed' then 'completed' else v_booking_status end;
  end if;

  update public.disputes
  set status = v_next_dispute_status,
      resolution_notes = p_resolution_notes,
      resolved_by = auth.uid(),
      resolved_at = now()
  where id = p_dispute_id;

  if v_booking_status = 'disputed' and v_next_booking_status <> v_booking_status then
    update public.bookings set status = v_next_booking_status where id = v_booking_id;
  end if;

  insert into public.booking_events (booking_id, event_type, actor_id, metadata)
  values (
    v_booking_id, 'dispute_resolved', auth.uid(),
    jsonb_build_object(
      'dispute_id', p_dispute_id,
      'outcome', p_outcome,
      'next_booking_status', v_next_booking_status
    )
  );

  return jsonb_build_object(
    'success', true,
    'dispute_status', v_next_dispute_status,
    'booking_status', v_next_booking_status
  );
end;
$$;

grant execute on function public.resolve_dispute(uuid, text, text) to authenticated;