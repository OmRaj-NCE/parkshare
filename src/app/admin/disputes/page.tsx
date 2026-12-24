import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import styles from './Disputes.module.css'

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

export default async function AdminDisputesPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: disputes } = await supabase
    .from('disputes')
    .select(`
      id, dispute_type, description, status, created_at,
      bookings(id, start_at, end_at, booking_value, status,
        parking_spaces(title, locality, city))
    `)
    .order('created_at', { ascending: false })

  const openCount = (disputes ?? []).filter((d) => d.status === 'open' || d.status === 'under_review').length

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Disputes</h1>
        {openCount > 0 && <Badge variant="warning">{openCount} open</Badge>}
      </div>

      {(!disputes || disputes.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No disputes.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {disputes.map((dispute) => {
            const booking = (dispute as any).bookings
            const space = booking?.parking_spaces
            return (
              <Card padded key={dispute.id}>
                <Link href={`/admin/disputes/${dispute.id}`} className={styles.link}>
                  <div className={styles.row}>
                    <div>
                      <p className={styles.disputeTitle}>
                        {TYPE_LABELS[dispute.dispute_type] ?? dispute.dispute_type}
                        {' · '}
                        {space?.title ?? 'Unknown space'}
                      </p>
                      <p className={styles.meta}>
                        {space?.locality}, {space?.city} · {formatDateTime(dispute.created_at)}
                      </p>
                      <p className={styles.description}>{dispute.description}</p>
                      <p className={styles.meta}>
                        Booking value: ₹{booking?.booking_value} · Booking status: {booking?.status}
                      </p>
                    </div>
                    <div className={styles.right}>
                      <Badge variant={STATUS_VARIANT[dispute.status] ?? 'neutral'}>
                        {dispute.status.replace('_', ' ')}
                      </Badge>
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