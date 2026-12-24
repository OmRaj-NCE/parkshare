import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import styles from './Payments.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending: 'warning',
  success: 'success',
  failed: 'danger',
  refunded: 'info',
  partially_refunded: 'info',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function AdminPaymentsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: payments } = await supabase
    .from('payments')
    .select(`
      id, amount, status, gateway, gateway_payment_id, idempotency_key,
      failure_reason, created_at, booking_id,
      bookings(parking_spaces(title))
    `)
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div>
      <h1 className={styles.title}>Payments</h1>
      <p className={styles.lead}>
        Most recent 200 payment records. All payments are simulated in test mode.
      </p>

      {(!payments || payments.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No payments yet.</p>
        </Card>
      ) : (
        <div className={styles.table}>
          <div className={styles.header}>
            <span>Date</span>
            <span>Booking</span>
            <span>Amount</span>
            <span>Status</span>
            <span>Gateway</span>
          </div>
          {payments.map((p) => {
            const booking = (p as any).bookings
            const space = booking?.parking_spaces
            return (
              <div key={p.id} className={styles.row}>
                <span className={styles.small}>{formatDateTime(p.created_at)}</span>
                <span>{space?.title ?? 'Unknown'}</span>
                <span>₹{p.amount}</span>
                <span>
                  <Badge variant={STATUS_VARIANT[p.status] ?? 'neutral'}>
                    {p.status}
                  </Badge>
                </span>
                <span className={styles.small}>{p.gateway}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}