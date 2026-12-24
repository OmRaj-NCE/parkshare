import styles from './BookingTimeline.module.css'

type Event = {
  id: string
  event_type: string
  metadata: Record<string, unknown> | null
  created_at: string
  actor_id: string | null
}

const EVENT_LABELS: Record<string, string> = {
  created: 'Booking created',
  payment_confirmed_test_mode: 'Payment confirmed (test mode)',
  payment_failed: 'Payment failed',
  host_approved: 'Host approved',
  host_rejected: 'Host rejected',
  cancelled: 'Booking cancelled',
  checked_in: 'Checked in',
  checked_out: 'Checked out',
  completed: 'Booking completed',
  expired: 'Hold expired',
  disputed: 'Dispute opened',
  dispute_resolved: 'Dispute resolved',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function BookingTimeline({ events }: { events: Event[] }) {
  if (events.length === 0) {
    return <p className={styles.empty}>No events yet.</p>
  }

  return (
    <ol className={styles.timeline}>
      {events.map((event) => (
        <li key={event.id} className={styles.item}>
          <span className={styles.dot} />
          <div>
            <p className={styles.label}>
              {EVENT_LABELS[event.event_type] ?? event.event_type}
            </p>
            <p className={styles.time}>{formatDateTime(event.created_at)}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}