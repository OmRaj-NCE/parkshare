-- ============================================================
-- ParkShare Migration 0003: payments, OTP, reviews, payouts,
-- disputes, notifications, operators, admin, settings
-- ============================================================

-- ------------------------------------------------------------
-- payments
-- ------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null default 'pending'
    check (status in ('pending', 'success', 'failed', 'refunded', 'partially_refunded')),
  gateway text not null default 'simulated',
  gateway_payment_id text,
  gateway_order_id text,
  idempotency_key text not null unique,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

create index payments_booking_id_idx on public.payments(booking_id);
create index payments_status_idx on public.payments(status);

-- ------------------------------------------------------------
-- payment_webhook_events
-- ------------------------------------------------------------
create table public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  gateway text not null,
  gateway_event_id text not null,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (gateway, gateway_event_id)
);

create index payment_webhook_events_processed_idx on public.payment_webhook_events(processed_at);

-- ------------------------------------------------------------
-- otp_sessions
-- ------------------------------------------------------------
create table public.otp_sessions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  purpose text not null check (purpose in ('entry', 'exit')),
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  attempt_count integer not null default 0,
  max_attempts integer not null default 5,
  created_at timestamptz not null default now()
);

create index otp_sessions_booking_id_idx on public.otp_sessions(booking_id);
create index otp_sessions_purpose_idx on public.otp_sessions(purpose);

-- Only one active (unused, unexpired) code per booking per purpose
create unique index otp_sessions_one_active_idx
  on public.otp_sessions(booking_id, purpose)
  where used_at is null;

-- ------------------------------------------------------------
-- reviews
-- ------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  parking_space_id uuid not null references public.parking_spaces(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  host_response text,
  host_responded_at timestamptz,
  created_at timestamptz not null default now()
);

create index reviews_parking_space_id_idx on public.reviews(parking_space_id);
create index reviews_customer_id_idx on public.reviews(customer_id);

-- ------------------------------------------------------------
-- favourites
-- ------------------------------------------------------------
create table public.favourites (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  parking_space_id uuid not null references public.parking_spaces(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (customer_id, parking_space_id)
);

create index favourites_customer_id_idx on public.favourites(customer_id);

-- ------------------------------------------------------------
-- payouts and payout_ledger
-- ------------------------------------------------------------
create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'paid', 'failed', 'cancelled')),
  method text,
  reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger payouts_set_updated_at
before update on public.payouts
for each row execute function public.set_updated_at();

create index payouts_host_id_idx on public.payouts(host_id);
create index payouts_status_idx on public.payouts(status);

create table public.payout_ledger (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  payout_id uuid references public.payouts(id) on delete set null,
  entry_type text not null check (entry_type in ('earning', 'adjustment', 'payout', 'refund_clawback')),
  amount numeric(10,2) not null,
  description text,
  created_at timestamptz not null default now()
);

create index payout_ledger_host_id_idx on public.payout_ledger(host_id);
create index payout_ledger_booking_id_idx on public.payout_ledger(booking_id);

-- ------------------------------------------------------------
-- disputes
-- ------------------------------------------------------------
create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  raised_by uuid not null references public.profiles(id) on delete cascade,
  dispute_type text not null check (dispute_type in ('damage', 'overstay', 'payment', 'access', 'other')),
  description text not null,
  status text not null default 'open'
    check (status in ('open', 'under_review', 'resolved', 'rejected')),
  resolution_notes text,
  resolved_by uuid references public.profiles(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger disputes_set_updated_at
before update on public.disputes
for each row execute function public.set_updated_at();

create index disputes_booking_id_idx on public.disputes(booking_id);
create index disputes_status_idx on public.disputes(status);

-- ------------------------------------------------------------
-- notifications
-- ------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_id_idx on public.notifications(user_id);
create index notifications_unread_idx on public.notifications(user_id) where read_at is null;

-- ------------------------------------------------------------
-- operators, staff, facilities, facility_slots
-- ------------------------------------------------------------
create table public.operators (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null,
  contact_email text,
  contact_phone text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger operators_set_updated_at
before update on public.operators
for each row execute function public.set_updated_at();

create index operators_owner_id_idx on public.operators(owner_id);

create table public.operator_staff (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.operators(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission_level text not null default 'staff'
    check (permission_level in ('staff', 'manager')),
  created_at timestamptz not null default now(),
  unique (operator_id, user_id)
);

create index operator_staff_operator_id_idx on public.operator_staff(operator_id);

create table public.facilities (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.operators(id) on delete cascade,
  name text not null,
  address_line text not null,
  locality text not null,
  city text not null default 'Patna',
  latitude double precision,
  longitude double precision,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger facilities_set_updated_at
before update on public.facilities
for each row execute function public.set_updated_at();

create index facilities_operator_id_idx on public.facilities(operator_id);

create table public.facility_slots (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete cascade,
  parking_space_id uuid references public.parking_spaces(id) on delete set null,
  slot_label text not null,
  slot_type text not null default 'car'
    check (slot_type in ('two_wheeler', 'car', 'suv', 'van', 'commercial')),
  status text not null default 'available'
    check (status in ('available', 'occupied', 'maintenance', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (facility_id, slot_label)
);

create trigger facility_slots_set_updated_at
before update on public.facility_slots
for each row execute function public.set_updated_at();

create index facility_slots_facility_id_idx on public.facility_slots(facility_id);
create index facility_slots_parking_space_id_idx on public.facility_slots(parking_space_id);

-- ------------------------------------------------------------
-- coupons
-- ------------------------------------------------------------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value >= 0),
  max_discount numeric(10,2),
  min_booking_value numeric(10,2) default 0,
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  usage_limit integer,
  used_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- support_tickets
-- ------------------------------------------------------------
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  description text not null,
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'resolved', 'closed')),
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger support_tickets_set_updated_at
before update on public.support_tickets
for each row execute function public.set_updated_at();

create index support_tickets_user_id_idx on public.support_tickets(user_id);
create index support_tickets_status_idx on public.support_tickets(status);

-- ------------------------------------------------------------
-- audit_logs
-- ------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_actor_id_idx on public.audit_logs(actor_id);
create index audit_logs_action_idx on public.audit_logs(action);
create index audit_logs_created_at_idx on public.audit_logs(created_at);

-- ------------------------------------------------------------
-- platform_settings
-- ------------------------------------------------------------
create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create trigger platform_settings_set_updated_at
before update on public.platform_settings
for each row execute function public.set_updated_at();

-- Seed default settings
insert into public.platform_settings (key, value) values
  ('commission_percent', '15'::jsonb),
  ('cancellation_window_hours', '24'::jsonb),
  ('hold_duration_minutes', '15'::jsonb),
  ('otp_expiry_minutes', '30'::jsonb)
on conflict (key) do nothing;