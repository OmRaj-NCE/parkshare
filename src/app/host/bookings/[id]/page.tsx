import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import HostBookingActions from './HostBookingActions'
import VerifyCodeForm from './VerifyCodeForm'
import BookingTimeline from '@/components/booking/BookingTimeline'
import DisputeSection from '@/components/booking/DisputeSection'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'
import styles from './HostBookingDetail.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function HostBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { user } = await requireRole('host')
  const { id } = await params
  const supabase = await createClient()

  const { data: booking } = await supabase
    .from('bookings')
    .select(`
      id, start_at, end_at, booking_value, platform_commission,
      host_earnings, status, hold_expires_at, created_at,
      parking_spaces(id, title, locality, city, address_line, host_id),
      vehicles(registration_number, vehicle_type, make, model, color),
      profiles!bookings_customer_id_fkey(full_name, phone)
    `)
    .eq('id', id)
    .single()

  if (!booking) {
    notFound()
  }

  const space = (booking as any).parking_spaces
  if (space?.host_id !== user.id) {
    notFound()
  }

  const vehicle = (booking as any).vehicles
  const customer = (booking as any).profiles
  const status = booking.status as BookingStatus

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

  return (
    <div>
      <Link href="/host/bookings" className={styles.back}>← Back to booking requests</Link>
      <div className={styles.header}>
        <h1 className={styles.title}>Booking details</h1>
        <Badge variant={STATUS_VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>
      </div>

      <Card padded className={styles.section}>
        <p className={styles.spaceTitle}>{space?.title}</p>
        <p className={styles.meta}>{space?.locality}, {space?.city}</p>
        <p className={styles.address}>{space?.address_line}</p>
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Customer</h2>
        <p>{customer?.full_name ?? 'Unknown'}</p>
        <p className={styles.meta}>{customer?.phone ?? 'No phone on file'}</p>
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Booking</h2>
        <p><strong>From:</strong> {formatDateTime(booking.start_at)}</p>
        <p><strong>To:</strong> {formatDateTime(booking.end_at)}</p>
        <p><strong>Vehicle:</strong> {vehicle?.registration_number}
          {vehicle?.make ? ` · ${vehicle.make}` : ''}
          {vehicle?.model ? ` ${vehicle.model}` : ''}
        </p>
        <p><strong>Booking value:</strong> ₹{booking.booking_value}</p>
        <p><strong>Platform commission:</strong> ₹{booking.platform_commission}</p>
        <p><strong>Your earnings:</strong> ₹{booking.host_earnings}</p>
      </Card>

      <HostBookingActions bookingId={booking.id} status={status} />

      {(status === 'confirmed' || status === 'checked_in') && (
        <Card padded className={styles.section}>
          <VerifyCodeForm bookingId={booking.id} status={status} />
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
          viewerIsHost={true}
        />
      </Card>
    </div>
  )
}