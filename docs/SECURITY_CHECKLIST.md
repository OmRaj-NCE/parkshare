# ParkShare Security Checklist

Last updated: Part 27

This checklist tracks security controls implemented in the ParkShare MVP.
Items marked **PRODUCTION BLOCKER** must be resolved before handling
real customer payments or production data.

## Authentication and sessions

| Control | Status | Notes |
|---|---|---|
| Supabase Auth with email/password | ✅ | Part 9 |
| Email confirmation on signup | ✅ | Part 9 |
| Session refresh via middleware | ✅ | Part 9 |
| Password reset flow | ✅ | Part 9 |
| Role-based route guards (server-side) | ✅ | Part 10, 14, 24, 25 |
| Service role key never exposed to browser | ✅ | Verified in every part |
| Password min length 8 | ✅ | Part 9 |
| MFA (two-factor authentication) | ❌ | **PRODUCTION BLOCKER** for admin accounts |
| Session invalidation on password change | ⚠️ | Supabase default; verify in Part 31 |

## Authorization and data access

| Control | Status | Notes |
|---|---|---|
| Row Level Security on all 26+ tables | ✅ | Part 8 |
| Customer sees only own data | ✅ | Part 8 RLS policies |
| Host sees only own spaces and bookings | ✅ | Part 8 RLS policies |
| Operator staff sees only assigned operator | ✅ | Part 24 RLS policies |
| Admin access via server-side role check | ✅ | Part 10, 25 |
| Admin RLS policies for all admin tables | ✅ | Part 25 |
| `booking_events_insert` restricted to participants | ✅ | Part 26 |
| Sensitive addresses hidden before confirmation | ✅ | Part 16 (no `address_line` in public queries) |
| Host sees only customer contact for own bookings | ✅ | Part 19 |
| Security definer functions check `auth.uid()` | ✅ | All RPC functions |
| Admin cannot revoke own admin role | ✅ | Part 25 |
| Last admin cannot be revoked | ✅ | Part 25 |

## Input validation

| Control | Status | Notes |
|---|---|---|
| Zod schemas for vehicle, booking, dispute, support ticket | ✅ | Part 27 |
| Zod schemas for parking space, availability | ✅ | Part 27 |
| Server-side validation on all actions | ✅ | Parts 13–26 |
| HTML form validation as first layer | ✅ | Every form |
| File upload type and size validation | ✅ | Part 15 (JPEG/PNG/WebP, 5 MB) |
| Photo count limit (8 per listing) | ✅ | Part 15 |
| Registration number normalization (uppercase) | ✅ | Part 13 |

## Rate limiting

| Control | Status | Notes |
|---|---|---|
| Database-backed rate limiter | ✅ | Part 27 |
| Booking creation: 10 / 5 min | ✅ | Part 27 |
| OTP verification: 10 / 5 min per booking | ✅ | Part 27 |
| Dispute opening: 5 / hour | ✅ | Part 27 |
| Support ticket: 5 / hour | ✅ | Part 27 |
| Login attempt rate limit | ❌ | **PRODUCTION BLOCKER** — Supabase Auth has its own limits; verify in Part 31 |
| Rate limiter fails open | ⚠️ | Deliberate choice for MVP; review for payment actions in Part 31 |

## Transport and headers

| Control | Status | Notes |
|---|---|---|
| HTTPS in production | ✅ | Vercel enforces HTTPS (Part 30) |
| HSTS in production | ✅ | Part 27 |
| X-Frame-Options: DENY | ✅ | Part 27 |
| X-Content-Type-Options: nosniff | ✅ | Part 27 |
| Referrer-Policy | ✅ | Part 27 |
| Permissions-Policy | ✅ | Part 27 |
| Content Security Policy (CSP) | ❌ | **PRODUCTION BLOCKER** — needs careful testing with Next.js |
| Secure cookies (httpOnly, secure, sameSite) | ✅ | Supabase default |

## Payment security

| Control | Status | Notes |
|---|---|---|
| Payment webhook idempotency | ✅ | Part 21 (`payment_webhook_events` unique) |
| Webhook signature verification | ❌ | **PRODUCTION BLOCKER** — required for real gateway |
| Payment amount verified server-side | ✅ | Part 18 (calculated, not trusted from client) |
| Payment row required before confirmation | ✅ | Part 21 (`verifyPaymentAndConfirm`) |
| Concurrent confirm race condition handling | ✅ | Part 21 (exclusion constraint + conditional update) |
| Refund recorded in `payments` table | ✅ | Part 20, 23 |
| Real payment gateway integration | ❌ | Not in MVP — simulated gateway only |
| PCI compliance | ❌ | **PRODUCTION BLOCKER** — use hosted gateway, never touch card data |

## OTP and verification codes

| Control | Status | Notes |
|---|---|---|
| 6-digit code | ✅ | Part 22 |
| Hashed at rest (SHA-256 with booking-id salt) | ✅ | Part 22 |
| Single-use (used_at timestamp) | ✅ | Part 22 |
| Expiry (30 min default) | ✅ | Part 22 |
| Rate limit (5 attempts per code) | ✅ | Part 22 |
| Additional rate limit (10 / 5 min per booking) | ✅ | Part 27 |
| Regeneration invalidates old code | ✅ | Part 22 |
| Cryptographically secure generation | ⚠️ | Uses Postgres `random()` — acceptable for MVP, upgrade to `gen_random_bytes` or Node `crypto.randomInt` for production |
| SMS delivery | ❌ | Not in MVP — codes shown in app only |
| Email delivery | ❌ | Not in MVP |

## File uploads

| Control | Status | Notes |
|---|---|---|
| MIME type allowlist (JPEG/PNG/WebP) | ✅ | Part 15 (client and server) |
| File size limit (5 MB) | ✅ | Part 15 |
| Path scoped to user id | ✅ | Part 15 storage policy |
| Public bucket for listing photos | ✅ | Deliberate — listing photos are public |
| Upload ownership verified | ✅ | Part 15 (listing host check) |
| Orphan file cleanup on delete | ❌ | Known limitation — files remain when listing is deleted |

## Audit logging

| Control | Status | Notes |
|---|---|---|
| `audit_logs` table | ✅ | Part 7 |
| Admin actions logged (role changes, verifications, settings) | ✅ | Parts 25 |
| Booking events logged | ✅ | Parts 18–23 |
| Rate limit exceeded logged | ✅ | Part 27 |
| Failed OTP verification logged | ✅ | Part 27 |
| Login/logout events logged | ❌ | Not implemented — requires Supabase auth hook |
| Failed login attempts logged | ❌ | Handled by Supabase Auth; not logged to our table |

## Error handling and information disclosure

| Control | Status | Notes |
|---|---|---|
| Raw Postgres errors not exposed to UI | ✅ | Most actions translate to friendly messages |
| Stack traces not shown in production | ✅ | Next.js default in production builds |
| Service role key never in client bundle | ✅ | Verified — only in `.env.local` |
| Health check endpoint does not leak internals | ⚠️ | Returns status and message; consider restricting to admin in production |

## Monitoring and incident response

| Control | Status | Notes |
|---|---|---|
| Error logging | ⚠️ | `console.error` — no centralized logging service |
| Uptime monitoring | ❌ | **PRODUCTION BLOCKER** — use free uptime checker (e.g. UptimeRobot) |
| Alerting | ❌ | **PRODUCTION BLOCKER** |
| Incident response plan | ❌ | **PRODUCTION BLOCKER** |
| Backup strategy | ❌ | Supabase Free has no PITR; manual export required before launch |
| Data breach notification procedure | ❌ | **PRODUCTION BLOCKER** — legal requirement in India (DPDP Act) |

## Legal and compliance

| Control | Status | Notes |
|---|---|---|
| Terms of Service (draft) | ⚠️ | Draft only — needs Indian lawyer review |
| Privacy Policy (draft) | ⚠️ | Draft only — needs Indian lawyer review |
| Cancellation & Refund Policy (draft) | ⚠️ | Draft only — needs Indian lawyer review |
| Data Protection compliance (DPDP Act) | ❌ | **PRODUCTION BLOCKER** — legal review required |
| Payment tax compliance (GST) | ❌ | **PRODUCTION BLOCKER** — CA review required |
| Insurance for damage/theft | ❌ | Not offered — must not promise coverage |

---

## Summary for Part 31 (production-readiness assessment)

**Must fix before real money and real customers:**

1. Webhook signature verification (real payment gateway)
2. MFA for admin accounts
3. Content Security Policy (CSP)
4. Login attempt rate limiting (verify Supabase Auth limits)
5. Uptime monitoring and alerting
6. Backup strategy (manual export or paid Supabase plan)
7. Incident response plan and data breach notification procedure
8. Legal review of Terms, Privacy, Refund policy
9. CA review of GST and tax compliance
10. PCI compliance — use a hosted payment gateway only

**Should fix before scale:**

- Upgrade OTP generation to cryptographic randomness
- Orphan storage file cleanup
- Centralized error logging
- CSP with careful testing
- Admin audit log for login events

**Already strong:**

- RLS on all tables with narrow policies
- Security definer functions with `auth.uid()` checks
- Server-side role guards on every protected route
- Input validation with Zod
- Rate limiting on sensitive actions
- Security headers
- Payment idempotency
- Double-booking prevention at database level