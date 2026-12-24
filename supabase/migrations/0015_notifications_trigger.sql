-- ============================================================
-- ParkShare Migration 0015: booking notification trigger and
-- tightened booking_events insert policy
-- ============================================================

-- 1. Tighten booking_events insert policy
drop policy if exists "booking_events_insert" on public.booking_events;

create policy "booking_events_insert" on public.booking_events
for insert to authenticated
with check (
  exists (
    select 1
    from public.bookings b
    join public.parking_spaces ps on ps.id = b.parking_space_id
    where b.id = booking_id
      and (b.customer_id = auth.uid() or ps.host_id = auth.uid())
  )
  or exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  )
);

-- 2. Notification trigger on booking_events
create or replace function public.notify_booking_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking record;
  v_type text;
  v_title text;
  v_body text;
  v_notify uuid[];
  v_uid uuid;
begin
  select b.id, b.customer_id, ps.host_id, ps.title as space_title
  into v_booking
  from public.bookings b
  join public.parking_spaces ps on ps.id = b.parking_space_id
  where b.id = new.booking_id;

  if v_booking.id is null then
    return new;
  end if;

  case new.event_type
    when 'created' then
      v_type := 'booking_created';
      v_title := 'New booking request';
      v_body := 'You have a new booking request for ' || coalesce(v_booking.space_title, 'your space') || '.';
      v_notify := array[v_booking.host_id];
    when 'host_approved' then
      v_type := 'booking_approved';
      v_title := 'Booking approved';
      v_body := 'Your booking request was approved. Please complete payment to confirm.';
      v_notify := array[v_booking.customer_id];
    when 'host_rejected' then
      v_type := 'booking_rejected';
      v_title := 'Booking rejected';
      v_body := 'Your booking request was rejected by the host.';
      v_notify := array[v_booking.customer_id];
    when 'payment_confirmed_test_mode' then
      v_type := 'booking_confirmed';
      v_title := 'Booking confirmed';
      v_body := 'Your booking for ' || coalesce(v_booking.space_title, 'parking') || ' is confirmed.';
      v_notify := array[v_booking.customer_id, v_booking.host_id];
    when 'checked_in' then
      v_type := 'booking_checked_in';
      v_title := 'Vehicle checked in';
      v_body := 'Your vehicle has been checked in at ' || coalesce(v_booking.space_title, 'parking') || '.';
      v_notify := array[v_booking.customer_id];
    when 'checked_out' then
      v_type := 'booking_completed';
      v_title := 'Booking completed';
      v_body := 'Your booking for ' || coalesce(v_booking.space_title, 'parking') || ' is complete.';
      v_notify := array[v_booking.customer_id];
    when 'cancelled' then
      v_type := 'booking_cancelled';
      v_title := 'Booking cancelled';
      if new.actor_id = v_booking.customer_id then
        v_body := 'The customer cancelled the booking.';
        v_notify := array[v_booking.host_id];
      elsif new.actor_id = v_booking.host_id then
        v_body := 'The host cancelled the booking.';
        v_notify := array[v_booking.customer_id];
      else
        v_body := 'The booking was cancelled.';
        v_notify := array[v_booking.customer_id, v_booking.host_id];
      end if;
    when 'disputed' then
      v_type := 'booking_disputed';
      v_title := 'Dispute opened';
      v_body := 'A dispute was opened on a booking.';
      v_notify := array[v_booking.customer_id, v_booking.host_id];
    when 'dispute_resolved' then
      v_type := 'dispute_resolved';
      v_title := 'Dispute resolved';
      v_body := 'The dispute on your booking has been resolved.';
      v_notify := array[v_booking.customer_id, v_booking.host_id];
    when 'expired' then
      v_type := 'booking_expired';
      v_title := 'Booking expired';
      v_body := 'Your booking hold expired.';
      v_notify := array[v_booking.customer_id];
    when 'payment_failed' then
      v_type := 'payment_failed';
      v_title := 'Payment failed';
      v_body := 'Your payment for the booking failed. Please try again.';
      v_notify := array[v_booking.customer_id];
    else
      return new;
  end case;

  foreach v_uid in array v_notify loop
    if v_uid is not null then
      insert into public.notifications (user_id, type, title, body, data)
      values (
        v_uid,
        v_type,
        v_title,
        v_body,
        jsonb_build_object('booking_id', v_booking.id, 'event_type', new.event_type)
      );
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists booking_events_notify on public.booking_events;

create trigger booking_events_notify
after insert on public.booking_events
for each row execute function public.notify_booking_event();