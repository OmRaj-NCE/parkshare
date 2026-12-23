import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import styles from './Earnings.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function HostEarningsPage() {
  const { user } = await requireRole('host')
  const supabase = await createClient()

  // Get host's spaces
  const { data: spaces } = await supabase
    .from('parking_spaces')
    .select('id')
    .eq('host_id', user.id)
  const spaceIds = (spaces ?? []).map((s) => s.id)

  // Completed bookings on host's spaces
  let completedBookings: any[] = []
  if (spaceIds.length > 0) {
    const { data } = await supabase
      .from('bookings')
      .select(`
        id, start_at, end_at, booking_value, host_earnings, status,
        parking_spaces(title, locality, city)
      `)
      .in('parking_space_id', spaceIds)
      .in('status', ['completed', 'confirmed', 'checked_in'])
      .order('created_at', { ascending: false })
    completedBookings = data ?? []
  }

  const totalEarnings = completedBookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + Number(b.host_earnings), 0)

  const pendingEarnings = completedBookings
    .filter((b) => ['confirmed', 'checked_in'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.host_earnings), 0)

  return (
    <div>
      <h1 className={styles.title}>Earnings</h1>
      <p className={styles.lead}>
        Your earnings from completed and active bookings. Payouts are processed manually in the pilot phase.
      </p>

      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Completed earnings</p>
          <p className={styles.statValue}>₹{totalEarnings.toFixed(2)}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Pending (active bookings)</p>
          <p className={styles.statValue}>₹{pendingEarnings.toFixed(2)}</p>
        </Card>
      </div>

      <Card padded>
        <h2 className={styles.sectionTitle}>Booking earnings</h2>
        {completedBookings.length === 0 ? (
          <p className={styles.empty}>No earnings yet.</p>
        ) : (
          <div className={styles.table}>
            <div className={styles.tableHeader}>
              <span>Space</span>
              <span>Dates</span>
              <span>Booking value</span>
              <span>Your earnings</span>
              <span>Status</span>
            </div>
            {completedBookings.map((b) => (
              <div key={b.id} className={styles.tableRow}>
                <span>{b.parking_spaces?.title}</span>
                <span className={styles.small}>
                  {formatDateTime(b.start_at)} → {formatDateTime(b.end_at)}
                </span>
                <span>₹{b.booking_value}</span>
                <span className={styles.earnings}>₹{b.host_earnings}</span>
                <span>
                  <Badge variant={b.status === 'completed' ? 'success' : 'info'}>
                    {b.status}
                  </Badge>
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <p className={styles.note}>
        Note: Payout records and bank transfers are handled manually during the pilot.
        Automated payouts require a verified payment gateway and business KYC.
      </p>
    </div>
  )
}