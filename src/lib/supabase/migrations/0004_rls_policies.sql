-- ============================================================
-- ParkShare Migration 0004: Row Level Security policies
-- ============================================================

-- ------------------------------------------------------------
-- Helper functions (security definer, bypass RLS on user_roles)
-- ------------------------------------------------------------
create or replace function public.has_role(role_name text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and role = role_name
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.has_role('admin');
$$;

create or replace function public.owns_parking_space(space_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.parking_spaces
    where id = space_id
      and host_id = auth.uid()
  );
$$;

-- ------------------------------------------------------------
-- Enable RLS on every public table
-- ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.vehicles enable row level security;
alter table public.parking_spaces enable row level security;
alter table public.parking_photos enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_blocks enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.payments enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.otp_sessions enable row level security;
alter table public.reviews enable row level security;
alter table public.favourites enable row level security;
alter table public.payouts enable row level security;
alter table public.payout_ledger enable row level security;
alter table public.disputes enable row level security;
alter table public.notifications enable row level security;
alter table public.operators enable row level security;
alter table public.operator_staff enable row level security;
alter table public.facilities enable row level security;
alter table public.facility_slots enable row level security;
alter table public.coupons enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_logs enable row level security;
alter table public.platform_settings enable row level security;

-- ------------------------------------------------------------
-- Revoke broad default grants, then grant only what is needed
-- ------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

-- anon: read-only on public-facing tables
grant select on public.parking_spaces to anon;
grant select on public.parking_photos to anon;
grant select on public.reviews to anon;

-- authenticated: broad access, policies will filter rows
grant select, insert, update, delete on all tables in schema public to authenticated;

-- service_role keeps full access (bypasses RLS, server-only)
grant all on all tables in schema public to service_role;

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- user_roles
-- ------------------------------------------------------------
create policy "user_roles_select_own" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_roles_admin_all" on public.user_roles
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- vehicles
-- ------------------------------------------------------------
create policy "vehicles_select_own" on public.vehicles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "vehicles_insert_own" on public.vehicles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "vehicles_update_own" on public.vehicles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "vehicles_delete_own" on public.vehicles
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ------------------------------------------------------------
-- parking_spaces
-- ------------------------------------------------------------
create policy "parking_spaces_public_select" on public.parking_spaces
  for select to anon, authenticated
  using (status = 'active');

create policy "parking_spaces_host_select" on public.parking_spaces
  for select to authenticated
  using (host_id = (select auth.uid()));

create policy "parking_spaces_host_insert" on public.parking_spaces
  for insert to authenticated
  with check (host_id = (select auth.uid()));

create policy "parking_spaces_host_update" on public.parking_spaces
  for update to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()));

create policy "parking_spaces_admin_all" on public.parking_spaces
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- parking_photos
-- ------------------------------------------------------------
create policy "parking_photos_public_select" on public.parking_photos
  for select to anon, authenticated
  using (exists (
    select 1 from public.parking_spaces ps
    where ps.id = parking_space_id and ps.status = 'active'
  ));

create policy "parking_photos_host_all" on public.parking_photos
  for all to authenticated
  using ((select public.owns_parking_space(parking_space_id)))
  with check ((select public.owns_parking_space(parking_space_id)));

-- ------------------------------------------------------------
-- availability_rules / availability_blocks
-- ------------------------------------------------------------
create policy "availability_rules_public_select" on public.availability_rules
  for select to anon, authenticated
  using (exists (
    select 1 from public.parking_spaces ps
    where ps.id = parking_space_id and ps.status = 'active'
  ));

create policy "availability_rules_host_all" on public.availability_rules
  for all to authenticated
  using ((select public.owns_parking_space(parking_space_id)))
  with check ((select public.owns_parking_space(parking_space_id)));

create policy "availability_blocks_public_select" on public.availability_blocks
  for select to anon, authenticated
  using (exists (
    select 1 from public.parking_spaces ps
    where ps.id = parking_space_id and ps.status = 'active'
  ));

create policy "availability_blocks_host_all" on public.availability_blocks
  for all to authenticated
  using ((select public.owns_parking_space(parking_space_id)))
  with check ((select public.owns_parking_space(parking_space_id)));

-- ------------------------------------------------------------
-- bookings
-- ------------------------------------------------------------
create policy "bookings_customer_select" on public.bookings
  for select to authenticated
  using (customer_id = (select auth.uid()));

create policy "bookings_host_select" on public.bookings
  for select to authenticated
  using ((select public.owns_parking_space(parking_space_id)));

create policy "bookings_customer_insert" on public.bookings
  for insert to authenticated
  with check (customer_id = (select auth.uid()));

create policy "bookings_admin_all" on public.bookings
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- booking_events
-- ------------------------------------------------------------
create policy "booking_events_select" on public.booking_events
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_id = (select auth.uid())
           or (select public.owns_parking_space(b.parking_space_id)))
  ));

create policy "booking_events_insert" on public.booking_events
  for insert to authenticated
  with check (true);

-- ------------------------------------------------------------
-- payments
-- ------------------------------------------------------------
create policy "payments_customer_select" on public.payments
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id and b.customer_id = (select auth.uid())
  ));

create policy "payments_admin_all" on public.payments
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- otp_sessions
-- ------------------------------------------------------------
create policy "otp_sessions_customer_select" on public.otp_sessions
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id and b.customer_id = (select auth.uid())
  ));

create policy "otp_sessions_host_select" on public.otp_sessions
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (select public.owns_parking_space(b.parking_space_id))
  ));

create policy "otp_sessions_admin_all" on public.otp_sessions
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- reviews
-- ------------------------------------------------------------
create policy "reviews_public_select" on public.reviews
  for select to anon, authenticated
  using (true);

create policy "reviews_customer_insert" on public.reviews
  for insert to authenticated
  with check (customer_id = (select auth.uid()));

create policy "reviews_host_update" on public.reviews
  for update to authenticated
  using ((select public.owns_parking_space(parking_space_id)))
  with check ((select public.owns_parking_space(parking_space_id)));

create policy "reviews_admin_all" on public.reviews
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- favourites
-- ------------------------------------------------------------
create policy "favourites_select_own" on public.favourites
  for select to authenticated
  using (customer_id = (select auth.uid()));

create policy "favourites_insert_own" on public.favourites
  for insert to authenticated
  with check (customer_id = (select auth.uid()));

create policy "favourites_delete_own" on public.favourites
  for delete to authenticated
  using (customer_id = (select auth.uid()));

-- ------------------------------------------------------------
-- payouts / payout_ledger
-- ------------------------------------------------------------
create policy "payouts_host_select" on public.payouts
  for select to authenticated
  using (host_id = (select auth.uid()));

create policy "payouts_admin_all" on public.payouts
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "payout_ledger_host_select" on public.payout_ledger
  for select to authenticated
  using (host_id = (select auth.uid()));

create policy "payout_ledger_admin_all" on public.payout_ledger
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- disputes
-- ------------------------------------------------------------
create policy "disputes_raised_by_select" on public.disputes
  for select to authenticated
  using (raised_by = (select auth.uid()));

create policy "disputes_host_select" on public.disputes
  for select to authenticated
  using (exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (select public.owns_parking_space(b.parking_space_id))
  ));

create policy "disputes_insert" on public.disputes
  for insert to authenticated
  with check (raised_by = (select auth.uid()));

create policy "disputes_admin_all" on public.disputes
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- notifications
-- ------------------------------------------------------------
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications_admin_all" on public.notifications
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ------------------------------------------------------------
-- operators / operator_staff / facilities / facility_slots
-- ------------------------------------------------------------
create policy "operators_owner_select" on public.operators
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "operators_owner_all" on public.operators
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "operator_staff_select" on public.operator_staff
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "operator_staff_admin_all" on public.operator_staff
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "facilities_operator_select" on public.facilities
  for select to authenticated
  using (exists (
    select 1 from public.operators o
    where o.id = operator_id and o.owner_id = (select auth.uid())
  ));

create policy "facilities_operator_all" on public.facilities
  for all to authenticated
  using (exists (
    select 1 from public.operators o
    where o.id = operator_id and o.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.operators o
    where o.id = operator_id and o.owner_id = (select auth.uid())
  ));

create policy "facility_slots_operator_select" on public.facility_slots
  for select to authenticated
  using (exists (
    select 1 from public.facilities f
    join public.operators o on o.id = f.operator_id
    where f.id = facility_id and o.owner_id = (select auth.uid())
  ));

create policy "facility_slots_operator_all" on public.facility_slots
  for all to authenticated
  using (exists (
    select 1 from public.facilities f
    join public.operators o on o.id = f.operator_id
    where f.id = facility_id and o.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.facilities f
    join public.operators o on o.id = f.operator_id
    where f.id = facility_id and o.owner_id = (select auth.uid())
  ));

-- ------------------------------------------------------------
-- coupons / support_tickets / audit_logs / platform_settings
-- ------------------------------------------------------------
create policy "coupons_admin_all" on public.coupons
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "support_tickets_own_select" on public.support_tickets
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "support_tickets_own_insert" on public.support_tickets
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "support_tickets_admin_all" on public.support_tickets
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "audit_logs_admin_select" on public.audit_logs
  for select to authenticated
  using ((select public.is_admin()));

create policy "platform_settings_admin_all" on public.platform_settings
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- payment_webhook_events: service_role only (no authenticated policy)