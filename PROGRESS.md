# ParkShare Progress

## Part 1–25 — DONE

## Part 26 — Notifications and support tickets — DONE
- Migration 0015_notifications_trigger.sql:
  - tightened booking_events_insert policy to customer/host/admin
  - notify_booking_event() trigger on booking_events insert
    - maps event_type to notification type, title, body, recipients
    - notifies host on created; customer on approved/rejected/expired
    - notifies both on confirmed, disputed, dispute_resolved
    - notifies customer on checked_in/checked_out/payment_failed
    - notifies other party on cancelled (based on actor)
    - security definer so notification insert bypasses RLS
- Created src/lib/notifications/actions.ts:
  markNotificationRead, markAllNotificationsRead
- Created /notifications page (shared for all authenticated users)
- Created NotificationList component (client):
  - unread summary, mark one read, mark all read
  - new badge on unread notifications
- Updated Navbar: notification link with unread count badge
- Created src/lib/support/actions.ts:
  createSupportTicket, updateSupportTicket (admin)
- Created /customer/support page:
  - SupportTicketForm (subject, description, priority)
  - list of customer's tickets with status and priority badges
- Added Support to customer sidebar
- Created /admin/support-tickets/[id] detail page with TicketUpdateForm
  (status, priority, assigned_to)
- Linked admin support tickets list to detail page
- Tested:
  - booking lifecycle creates notifications for correct recipients
  - navbar badge shows unread count
  - notification page mark one / mark all read works
  - customer creates support ticket
  - admin updates ticket status and priority
  - RLS hides tickets from other customers
- Committed and pushed

## Part 27 — Next
- Security hardening: input validation with Zod, rate limiting,
  CSRF protection, security headers, audit log expansion
- Security checklist document