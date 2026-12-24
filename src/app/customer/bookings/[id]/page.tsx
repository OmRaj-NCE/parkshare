import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import BookingActions from './BookingActions'
import BookingCodes from './BookingCodes'
import BookingTimeline from '@/components/booking/BookingTimeline'
import DisputeSection from '@/components/booking/DisputeSection'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from './BookingDetail.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function CustomerBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { user } = await requireRole('customer')
  const { id } = await params
  const supabase = await createClient()

  const { data: booking } = await supabase
    .from('bookings')
    .select(`
      id, start_at, end_at, booking_value, platform_commission,
      host_earnings, status, hold_expires_at, created_at,
      parking_spaces(id, title, locality, city, address_line),
      vehicles(registration_number, vehicle_type)
    `)
    .eq('id', id)
    .single()

  if (!booking) {
    notFound()
  }

  const { data: events } = await supabase
    .from('booking_events')
    .select('id, event_type, metadata, created_at, actor_id')
    .eq('booking_id', id)
    .order('created_at', { ascending: true })

  const { data: disputes } = await supabase
    .from('disputes')
    .select('*')
    .eq('booking_id', id)
    .order('created_at', { ascending: false })

  const { data: payments } = await supabase
    .from('payments')
    .select('id, amount, status, gateway, created_at, failure_reason')
    .eq('booking_id', id)
    .order('created_at', { ascending: false })

  const space = (booking as any).parking_spaces
  const vehicle = (booking as any).vehicles
  const status = booking.status as BookingStatus

  return (
    <div>
      <Link href="/customer/bookings" className={styles.back}>← Back to bookings</Link>
      <div className={styles.header}>
        <h1 className={styles.title}>Booking details</h1>
        <Badge variant={STATUS_VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>
      </div>

      <Card padded className={styles.section}>
        <p className={styles.spaceTitle}>{space?.title}</p>
        <p className={styles.meta}>{space?.locality}, {space?.city}</p>
        {status === 'confirmed' || status === 'checked_in' ? (
          <p className={styles.address}>Address: {space?.address_line}</p>
        ) : (
          <p className={styles.privacyNote}>
            Exact address will be shown after your booking is confirmed.
          </p>
        )}
      </Card>

      <Card padded className={styles.section}>
        <p><strong>From:</strong> {formatDateTime(booking.start_at)}</p>
        <p><strong>To:</strong> {formatDateTime(booking.end_at)}</p>
        <p><strong>Vehicle:</strong> {vehicle?.registration_number} ({vehicle?.vehicle_type})</p>
      </Card>

      <Card padded className={styles.section}>
        <p><strong>Booking value:</strong> ₹{booking.booking_value}</p>
        <p><strong>Platform commission:</strong> ₹{booking.platform_commission}</p>
        <p><strong>Host earnings:</strong> ₹{booking.host_earnings}</p>
        {booking.hold_expires_at && (
          <p className={styles.holdNote}>
            Payment window expires: {formatDateTime(booking.hold_expires_at)}
          </p>
        )}
      </Card>

      {payments && payments.length > 0 && (
        <Card padded className={styles.section}>
          <h2 className={styles.sectionTitle}>Payments</h2>
          {payments.map((p) => (
            <p key={p.id} className={styles.paymentRow}>
              ₹{p.amount} · {p.status} · {p.gateway}
              {p.failure_reason ? ` (${p.failure_reason})` : ''}
            </p>
          ))}
        </Card>
      )}

      <BookingActions
        bookingId={booking.id}
        status={status}
      />

      {(status === 'confirmed' || status === 'checked_in') && (
        <Card padded className={styles.section}>
          <h2 className={styles.sectionTitle}>Verification codes</h2>
          <BookingCodes bookingId={booking.id} status={status} />
        </Card>
      )}

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Timeline</h2>
        <BookingTimeline events={events ?? []} />
      </Card>

      <Card padded className={styles.section}>
        <DisputeSection
          bookingId={booking.id}
          bookingStatus={status}
          disputes={disputes ?? []}
          viewerId={user.id}
          viewerIsHost={false}
        />
      </Card>
    </div>
  )
}