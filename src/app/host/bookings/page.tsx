import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { expireStaleHolds } from '@/lib/booking/expiry'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from './HostBookings.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function HostBookingsPage() {
  const { user } = await requireRole('host')
  const supabase = await createClient()

  await expireStaleHolds()

  // Get host's spaces
  const { data: spaces } = await supabase
    .from('parking_spaces')
    .select('id')
    .eq('host_id', user.id)

  const spaceIds = (spaces ?? []).map((s) => s.id)

  let bookings: any[] = []
  if (spaceIds.length > 0) {
    const { data } = await supabase
      .from('bookings')
      .select(`
        id, start_at, end_at, booking_value, status, created_at,
        parking_spaces(title, locality, city),
        vehicles(registration_number, vehicle_type),
        profiles!bookings_customer_id_fkey(full_name, phone)
      `)
      .in('parking_space_id', spaceIds)
      .order('created_at', { ascending: false })
    bookings = data ?? []
  }

  return (
    <div>
      <h1 className={styles.title}>Booking Requests</h1>
      {bookings.length === 0 ? (
        <Card padded>
          <p className={styles.empty}>No bookings yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {bookings.map((booking) => {
            const space = booking.parking_spaces
            const vehicle = booking.vehicles
            const customer = booking.profiles
            return (
              <Card padded key={booking.id}>
                <div className={styles.row}>
                  <div>
                    <Link href={`/host/bookings/${booking.id}`} className={styles.spaceLink}>
                      {space?.title}
                    </Link>
                    <p className={styles.meta}>{space?.locality}, {space?.city}</p>
                    <p className={styles.meta}>
                      {formatDateTime(booking.start_at)} → {formatDateTime(booking.end_at)}
                    </p>
                    <p className={styles.meta}>
                      Customer: {customer?.full_name ?? 'Unknown'} ({customer?.phone ?? 'no phone'})
                    </p>
                    <p className={styles.meta}>Vehicle: {vehicle?.registration_number} ({vehicle?.vehicle_type})</p>
                  </div>
                  <div className={styles.right}>
                    <Badge variant={STATUS_VARIANTS[booking.status as BookingStatus]}>
                      {STATUS_LABELS[booking.status as BookingStatus]}
                    </Badge>
                    <p className={styles.value}>₹{booking.booking_value}</p>
                    {booking.status === 'pending_host_approval' && (
                      <Link href={`/host/bookings/${booking.id}`} className={styles.reviewLink}>
                        Review request →
                      </Link>
                    )}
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