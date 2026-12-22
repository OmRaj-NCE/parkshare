# ParkShare — Architecture (living document)

## Stack
- Next.js (App Router) + React + TypeScript
- CSS Modules (no Tailwind)
- Supabase PostgreSQL + Auth + Storage
- Leaflet + OpenStreetMap
- Vitest + Playwright

## Folder structure
- `src/app/(public)` — public pages
- `src/app/(auth)` — login/register
- `src/app/customer`, `host`, `operator`, `admin` — role dashboards
- `src/lib` — shared logic (supabase, auth, booking, validation, utils)
- `src/components` — UI, layout, parking, booking, dashboard
- `supabase/migrations` — SQL migrations (versioned)
- `docs` — business and technical docs
- `tests/unit`, `tests/e2e` — automated tests

## Core domain rules (to be implemented)
- Booking statuses: pending_host_approval, awaiting_payment, confirmed,
  checked_in, completed, cancelled, expired, disputed
- Double-booking prevented at the database level (PostgreSQL constraint + transaction)
- OTP codes: cryptographically random, hashed at rest, single-use, expiry, rate-limited
- Admin authorization enforced on the server, never by a frontend flag only
- Service-role key never exposed to the browser

## Status
- Part 3 complete: scaffold + folder structure + dev server running