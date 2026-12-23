import type { BookingStatus } from './status'

/**
 * Allowed status transitions. If a transition is not listed here,
 * the booking action must reject it.
 *
 * Key = current status, value = array of allowed next statuses.
 */
export const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending_host_approval: ['awaiting_payment', 'cancelled', 'expired'],
  awaiting_payment: ['confirmed', 'cancelled', 'expired'],
  confirmed: ['checked_in', 'cancelled', 'disputed'],
  checked_in: ['completed', 'disputed'],
  completed: [],
  cancelled: [],
  expired: [],
  disputed: ['completed', 'cancelled'],
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false
}

export function assertTransition(from: BookingStatus, to: BookingStatus): string | null {
  if (!canTransition(from, to)) {
    return `Cannot move booking from "${from}" to "${to}"`
  }
  return null
}

export function isTerminal(status: BookingStatus): boolean {
  return ['completed', 'cancelled', 'expired'].includes(status)
}