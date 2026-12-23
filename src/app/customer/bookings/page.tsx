import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { expireStaleHolds } from '@/lib/booking/expiry'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from './Bookings.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function CustomerBookingsPage() {
  const { user } = await requireRole('customer')
  const supabase = await createClient()

  await expireStaleHolds()

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      id, start_at, end_at, booking_value, status, created_at,
      parking_spaces(title, locality, city),
      vehicles(registration_number, vehicle_type)
    `)
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 className={styles.title}>My Bookings</h1>
      {(!bookings || bookings.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No bookings yet. Find a parking space to get started.</p>
          <Link href="/find-parking">Find parking</Link>
        </Card>
      ) : (
        <div className={styles.list}>
          {bookings.map((booking) => {
            const space = (booking as any).parking_spaces
            const vehicle = (booking as any).vehicles
            return (
              <Card padded key={booking.id}>
                <Link href={`/customer/bookings/${booking.id}`} className={styles.link}>
                  <div className={styles.row}>
                    <div>
                      <p className={styles.spaceTitle}>{space?.title ?? 'Parking space'}</p>
                      <p className={styles.meta}>{space?.locality}, {space?.city}</p>
                      <p className={styles.meta}>
                        {formatDateTime(booking.start_at)} → {formatDateTime(booking.end_at)}
                      </p>
                      <p className={styles.meta}>Vehicle: {vehicle?.registration_number}</p>
                    </div>
                    <div className={styles.right}>
                      <Badge variant={STATUS_VARIANTS[booking.status as BookingStatus]}>
                        {STATUS_LABELS[booking.status as BookingStatus]}
                      </Badge>
                      <p className={styles.value}>₹{booking.booking_value}</p>
                    </div>
                  </div>
                </Link>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}