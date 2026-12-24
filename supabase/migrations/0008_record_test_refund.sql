-- ============================================================
-- ParkShare Migration 0008: record_test_refund function
-- ============================================================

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