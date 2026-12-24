import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import ResolveDisputeForm from './ResolveDisputeForm'
import styles from './DisputeDetail.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  open: 'warning',
  under_review: 'info',
  resolved: 'success',
  rejected: 'neutral',
}

const TYPE_LABELS: Record<string, string> = {
  damage: 'Damage',
  overstay: 'Overstay',
  payment: 'Payment',
  access: 'Access',
  other: 'Other',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function AdminDisputeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole('admin')
  const { id } = await params
  const supabase = await createClient()

  const { data: dispute } = await supabase
    .from('disputes')
    .select(`
      id, dispute_type, description, status, resolution_notes,
      created_at, resolved_at,
      bookings(id, start_at, end_at, booking_value, status, customer_id,
        parking_spaces(title, locality, city))
    `)
    .eq('id', id)
    .single()

  if (!dispute) {
    notFound()
  }

  const booking = (dispute as any).bookings
  const space = booking?.parking_spaces

  const { data: payments } = await supabase
    .from('payments')
    .select('id, amount, status, gateway, created_at, failure_reason')
    .eq('booking_id', booking?.id)
    .order('created_at', { ascending: false })

  return (
    <div>
      <Link href="/admin/disputes" className={styles.back}>← Back to disputes</Link>
      <div className={styles.header}>
        <h1 className={styles.title}>
          {TYPE_LABELS[dispute.dispute_type] ?? dispute.dispute_type} dispute
        </h1>
        <Badge variant={STATUS_VARIANT[dispute.status] ?? 'neutral'}>
          {dispute.status.replace('_', ' ')}
        </Badge>
      </div>

      <Card padded className={styles.section}>
        <p className={styles.disputeDescription}>{dispute.description}</p>
        <p className={styles.meta}>Opened {formatDateTime(dispute.created_at)}</p>
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Booking</h2>
        <p className={styles.spaceTitle}>{space?.title}</p>
        <p className={styles.meta}>{space?.locality}, {space?.city}</p>
        <p className={styles.meta}>
          {formatDateTime(booking?.start_at)} → {formatDateTime(booking?.end_at)}
        </p>
        <p className={styles.meta}>
          Booking value: ₹{booking?.booking_value} · Status: {booking?.status}
        </p>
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

      {dispute.resolution_notes ? (
        <Card padded className={styles.section}>
          <h2 className={styles.sectionTitle}>Resolution</h2>
          <p>{dispute.resolution_notes}</p>
          {dispute.resolved_at && (
            <p className={styles.meta}>{formatDateTime(dispute.resolved_at)}</p>
          )}
        </Card>
      ) : (
        <Card padded className={styles.section}>
          <ResolveDisputeForm disputeId={dispute.id} />
        </Card>
      )}
    </div>
  )
}