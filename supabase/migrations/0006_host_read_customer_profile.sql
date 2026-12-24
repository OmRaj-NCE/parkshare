-- ============================================================
-- ParkShare Migration 0006: host can read customer profile
-- for bookings on the host's spaces
-- ============================================================

create policy "profiles_host_read_booking_customer"
on public.profiles
for select
to authenticated
using (
  exists (
    select 1
    from public.bookings b
    join public.parking_spaces ps on ps.id = b.parking_space_id
    where b.customer_id = profiles.id
      and ps.host_id = auth.uid()
  )
);