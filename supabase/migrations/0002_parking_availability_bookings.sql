-- ============================================================
-- ParkShare Migration 0002: parking, availability, bookings
-- ============================================================

create extension if not exists btree_gist;

-- Booking status enum
create type public.booking_status as enum (
  'pending_host_approval',
  'awaiting_payment',
  'confirmed',
  'checked_in',
  'completed',
  'cancelled',
  'expired',
  'disputed'
);

-- ------------------------------------------------------------
-- parking_spaces
-- ------------------------------------------------------------
create table public.parking_spaces (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  space_type text not null default 'residential'
    check (space_type in ('residential', 'commercial')),
  address_line text not null,
  locality text not null,
  city text not null default 'Patna',
  latitude double precision,
  longitude double precision,
  vehicle_types text[] not null default array['car']
    check (
      vehicle_types <@ array['two_wheeler','car','suv','van','commercial']::text[]
      and array_length(vehicle_types, 1) > 0
    ),
  price_per_hour numeric(10,2) not null check (price_per_hour >= 0),
  price_per_day numeric(10,2) not null check (price_per_day >= 0),
  price_per_week numeric(10,2) not null check (price_per_week >= 0),
  booking_mode text not null default 'manual'
    check (booking_mode in ('instant', 'manual')),
  status text not null default 'draft'
    check (status in ('draft', 'pending_verification', 'active', 'paused', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger parking_spaces_set_updated_at
before update on public.parking_spaces
for each row execute function public.set_updated_at();

create index parking_spaces_host_id_idx on public.parking_spaces(host_id);
create index parking_spaces_status_idx on public.parking_spaces(status);
create index parking_spaces_locality_idx on public.parking_spaces(locality);
create index parking_spaces_city_idx on public.parking_spaces(city);

-- ------------------------------------------------------------
-- parking_photos
-- ------------------------------------------------------------
create table public.parking_photos (
  id uuid primary key default gen_random_uuid(),
  parking_space_id uuid not null references public.parking_spaces(id) on delete cascade,
  storage_path text not null,
  display_order integer not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

create index parking_photos_space_id_idx on public.parking_photos(parking_space_id);

-- ------------------------------------------------------------
-- availability_rules
-- ------------------------------------------------------------
create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  parking_space_id uuid not null references public.parking_spaces(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create index availability_rules_space_id_idx on public.availability_rules(parking_space_id);

-- ------------------------------------------------------------
-- availability_blocks
-- ------------------------------------------------------------
create table public.availability_blocks (
  id uuid primary key default gen_random_uuid(),
  parking_space_id uuid not null references public.parking_spaces(id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index availability_blocks_space_id_idx on public.availability_blocks(parking_space_id);
create index availability_blocks_range_idx on public.availability_blocks using gist (tstzrange(start_at, end_at, '[)'));

-- ------------------------------------------------------------
-- bookings
-- ------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  parking_space_id uuid not null references public.parking_spaces(id),
  customer_id uuid not null references public.profiles(id),
  vehicle_id uuid not null references public.vehicles(id),
  start_at timestamptz not null,
  end_at timestamptz not null,
  booking_value numeric(10,2) not null check (booking_value >= 0),
  platform_commission numeric(10,2) not null check (platform_commission >= 0),
  host_earnings numeric(10,2) not null check (host_earnings >= 0),
  status public.booking_status not null default 'pending_host_approval',
  hold_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create index bookings_parking_space_id_idx on public.bookings(parking_space_id);
create index bookings_customer_id_idx on public.bookings(customer_id);
create index bookings_status_idx on public.bookings(status);
create index bookings_start_at_idx on public.bookings(start_at);

-- Prevent overlapping confirmed/checked_in bookings for the same space
alter table public.bookings
add constraint no_overlapping_active_bookings
exclude using gist (
  parking_space_id with =,
  tstzrange(start_at, end_at, '[)') with &&
)
where (status in ('confirmed', 'checked_in'));

-- ------------------------------------------------------------
-- booking_events
-- ------------------------------------------------------------
create table public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  event_type text not null,
  actor_id uuid references public.profiles(id),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index booking_events_booking_id_idx on public.booking_events(booking_id);