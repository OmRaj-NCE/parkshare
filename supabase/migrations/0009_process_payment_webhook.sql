-- ============================================================
-- ParkShare Migration 0009: process_payment_webhook function
-- ============================================================

create or replace function public.process_payment_webhook(
  p_gateway text,
  p_gateway_event_id text,
  p_event_type text,
  p_gateway_payment_id text,
  p_booking_id uuid,
  p_amount numeric,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id uuid;
  v_booking_status text;
  v_result jsonb;
begin
  -- 1. Idempotency: insert the event. If duplicate, return already_processed.
  begin
    insert into public.payment_webhook_events (
      gateway, gateway_event_id, event_type, payload, processed_at
    ) values (
      p_gateway, p_gateway_event_id, p_event_type, p_payload, now()
    );
  exception when unique_violation then
    return jsonb_build_object('status', 'already_processed');
  end;

  -- 2. Find the payment
  select id into v_payment_id
  from public.payments
  where gateway_payment_id = p_gateway_payment_id
  limit 1;

  if v_payment_id is null then
    return jsonb_build_object('status', 'payment_not_found');
  end if;

  if p_event_type = 'payment.success' then
    -- 3. Update payment to success
    update public.payments
    set status = 'success', failure_reason = null
    where id = v_payment_id;

    -- 4. Confirm the booking if still awaiting_payment
    select status into v_booking_status
    from public.bookings
    where id = p_booking_id;

    if v_booking_status = 'awaiting_payment' then
      begin
        update public.bookings
        set status = 'confirmed', hold_expires_at = null
        where id = p_booking_id
          and status = 'awaiting_payment';

        insert into public.booking_events (booking_id, event_type, metadata)
        values (p_booking_id, 'payment_confirmed_test_mode',
                jsonb_build_object('payment_id', v_payment_id, 'gateway', p_gateway));

        v_result := jsonb_build_object('status', 'processed', 'booking_status', 'confirmed');
      exception when exclusion_violation then
        -- Space was taken during payment: refund and cancel
        update public.payments
        set status = 'refunded', failure_reason = 'space_taken_during_payment'
        where id = v_payment_id;

        update public.bookings
        set status = 'cancelled'
        where id = p_booking_id;

        insert into public.booking_events (booking_id, event_type, metadata)
        values (p_booking_id, 'cancelled',
                jsonb_build_object('reason', 'space_taken_during_payment'));

        v_result := jsonb_build_object('status', 'refunded_space_taken');
      end;
    else
      v_result := jsonb_build_object('status', 'processed', 'booking_status', v_booking_status);
    end if;

  elsif p_event_type = 'payment.failed' then
    update public.payments
    set status = 'failed', failure_reason = 'simulated_gateway_failure'
    where id = v_payment_id;

    insert into public.booking_events (booking_id, event_type, metadata)
    values (p_booking_id, 'payment_failed',
            jsonb_build_object('payment_id', v_payment_id, 'gateway', p_gateway));

    v_result := jsonb_build_object('status', 'processed', 'booking_status', 'unchanged');
  else
    v_result := jsonb_build_object('status', 'ignored_event_type');
  end if;

  return v_result;
end;
$$;

grant execute on function public.process_payment_webhook(
  text, text, text, text, uuid, numeric, jsonb
) to authenticated, anon;