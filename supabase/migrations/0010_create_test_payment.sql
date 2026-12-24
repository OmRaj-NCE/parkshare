-- ============================================================
-- ParkShare Migration 0010: create_test_payment function
-- ============================================================

create or replace function public.create_test_payment(
  p_booking_id uuid,
  p_gateway_payment_id text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_status text;
  v_booking_value numeric;
  v_payment_id uuid;
begin
  select customer_id, status, booking_value
  into v_customer_id, v_status, v_booking_value
  from public.bookings
  where id = p_booking_id;

  if v_customer_id is null then
    raise exception 'Booking not found';
  end if;

  if v_customer_id <> auth.uid() then
    raise exception 'Not your booking';
  end if;

  if v_status <> 'awaiting_payment' then
    raise exception 'Booking is not awaiting payment';
  end if;

  insert into public.payments (
    booking_id, amount, currency, status, gateway,
    gateway_payment_id, idempotency_key
  ) values (
    p_booking_id, v_booking_value, 'INR', 'pending', 'simulated',
    p_gateway_payment_id, p_idempotency_key
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$$;

grant execute on function public.create_test_payment(uuid, text, text) to authenticated;