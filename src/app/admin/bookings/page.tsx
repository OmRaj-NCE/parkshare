import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from './Bookings.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function AdminBookingsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      id, start_at, end_at, booking_value, platform_commission, host_earnings,
      status, created_at,
      parking_spaces(title, locality, city),
      profiles!bookings_customer_id_fkey(full_name, phone)
    `)
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div>
      <h1 className={styles.title}>Bookings</h1>
      <p className={styles.lead}>Most recent 200 bookings across the platform.</p>

      {(!bookings || bookings.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No bookings yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {bookings.map((b) => {
            const space = (b as any).parking_spaces
            const customer = (b as any).profiles
            return (
              <Card padded key={b.id}>
                <div className={styles.row}>
                  <div>
                    <p className={styles.titleLine}>
                      {space?.title ?? 'Unknown space'}
                      <Badge variant={STATUS_VARIANTS[b.status as BookingStatus]}>
                        {STATUS_LABELS[b.status as BookingStatus]}
                      </Badge>
                    </p>
                    <p className={styles.meta}>
                      {space?.locality}, {space?.city}
                    </p>
                    <p className={styles.meta}>
                      {formatDateTime(b.start_at)} → {formatDateTime(b.end_at)}
                    </p>
                    <p className={styles.meta}>
                      Customer: {customer?.full_name ?? 'Unknown'} ({customer?.phone ?? 'no phone'})
                    </p>
                  </div>
                  <div className={styles.right}>
                    <p className={styles.value}>₹{b.booking_value}</p>
                    <p className={styles.meta}>Commission: ₹{b.platform_commission}</p>
                    <p className={styles.meta}>Host: ₹{b.host_earnings}</p>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}