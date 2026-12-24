import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from './Bookings.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function OperatorBookingsPage() {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context) redirect('/operator')

  const supabase = await createClient()
  const ownerId = context.operator.owner_id

  // Operator's spaces = spaces owned by the operator owner (who is also a host)
  const { data: spaces } = await supabase
    .from('parking_spaces')
    .select('id')
    .eq('host_id', ownerId)
  const spaceIds = (spaces ?? []).map((s) => s.id)

  let bookings: any[] = []
  if (spaceIds.length > 0) {
    const { data } = await supabase
      .from('bookings')
      .select(`
        id, start_at, end_at, booking_value, host_earnings, status, created_at,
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
      <h1 className={styles.title}>Bookings</h1>
      <p className={styles.lead}>
        All bookings on parking spaces owned by this operator.
      </p>
      {bookings.length === 0 ? (
        <Card padded>
          <p className={styles.empty}>No bookings yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {bookings.map((b) => {
            const space = b.parking_spaces
            const vehicle = b.vehicles
            const customer = b.profiles
            return (
              <Card padded key={b.id}>
                <Link href={`/operator/bookings/${b.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className={styles.row}>
                    <div>
                      <p className={styles.spaceTitle}>{space?.title}</p>
                      <p className={styles.meta}>{space?.locality}, {space?.city}</p>
                      <p className={styles.meta}>
                        {formatDateTime(b.start_at)} → {formatDateTime(b.end_at)}
                      </p>
                      <p className={styles.meta}>
                        Customer: {customer?.full_name ?? 'Unknown'} · Vehicle: {vehicle?.registration_number}
                      </p>
                    </div>
                    <div className={styles.right}>
                      <Badge variant={STATUS_VARIANTS[b.status as BookingStatus]}>
                        {STATUS_LABELS[b.status as BookingStatus]}
                      </Badge>
                      <p className={styles.earnings}>₹{b.host_earnings}</p>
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