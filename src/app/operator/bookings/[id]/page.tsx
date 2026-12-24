import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import VerifyCodeForm from '@/app/host/bookings/[id]/VerifyCodeForm'
import BookingTimeline from '@/components/booking/BookingTimeline'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from '@/app/host/bookings/[id]/HostBookingDetail.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function OperatorBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context) redirect('/operator')

  const { id } = await params
  const supabase = await createClient()

  const { data: booking } = await supabase
    .from('bookings')
    .select(`
      id, start_at, end_at, booking_value, host_earnings, status, created_at,
      parking_spaces(id, title, locality, city, host_id),
      vehicles(registration_number, vehicle_type),
      profiles!bookings_customer_id_fkey(full_name, phone)
    `)
    .eq('id', id)
    .single()

  if (!booking) notFound()
  const space = (booking as any).parking_spaces
  if (space?.host_id !== context.operator.owner_id) notFound()

  const vehicle = (booking as any).vehicles
  const customer = (booking as any).profiles
  const status = booking.status as BookingStatus

  const { data: events } = await supabase
    .from('booking_events')
    .select('id, event_type, metadata, created_at, actor_id')
    .eq('booking_id', id)
    .order('created_at', { ascending: true })

  return (
    <div>
      <Link href="/operator/bookings" className={styles.back}>← Back to bookings</Link>
      <div className={styles.header}>
        <h1 className={styles.title}>Booking details</h1>
        <Badge variant={STATUS_VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>
      </div>

      <Card padded className={styles.section}>
        <p className={styles.spaceTitle}>{space?.title}</p>
        <p className={styles.meta}>{space?.locality}, {space?.city}</p>
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Customer</h2>
        <p>{customer?.full_name ?? 'Unknown'}</p>
        <p className={styles.meta}>{customer?.phone ?? 'No phone'}</p>
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Booking</h2>
        <p><strong>From:</strong> {formatDateTime(booking.start_at)}</p>
        <p><strong>To:</strong> {formatDateTime(booking.end_at)}</p>
        <p><strong>Vehicle:</strong> {vehicle?.registration_number} ({vehicle?.vehicle_type})</p>
        <p><strong>Your earnings:</strong> ₹{booking.host_earnings}</p>
      </Card>

      {(status === 'confirmed' || status === 'checked_in') && (
        <Card padded className={styles.section}>
          <VerifyCodeForm bookingId={booking.id} status={status} />
        </Card>
      )}

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Timeline</h2>
        <BookingTimeline events={events ?? []} />
      </Card>
    </div>
  )
}