export type BookingStatus =
  | 'pending_host_approval'
  | 'awaiting_payment'
  | 'confirmed'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'disputed'

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending_host_approval: 'Pending host approval',
  awaiting_payment: 'Awaiting payment',
  confirmed: 'Confirmed',
  checked_in: 'Checked in',
  completed: 'Completed',
  cancelled: 'Cancelled',
  expired: 'Expired',
  disputed: 'Disputed',
}

export const STATUS_VARIANTS: Record<BookingStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending_host_approval: 'warning',
  awaiting_payment: 'info',
  confirmed: 'success',
  checked_in: 'info',
  completed: 'neutral',
  cancelled: 'danger',
  expired: 'neutral',
  disputed: 'danger',
}