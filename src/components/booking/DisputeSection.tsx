'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { openDispute } from '@/lib/dispute/actions'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import styles from './DisputeSection.module.css'

type Dispute = {
  id: string
  raised_by: string
  dispute_type: string
  description: string
  status: string
  resolution_notes: string | null
  resolved_at: string | null
  created_at: string
}

interface Props {
  bookingId: string
  bookingStatus: string
  disputes: Dispute[]
  viewerId: string
  viewerIsHost: boolean
}

const TYPE_LABELS: Record<string, string> = {
  damage: 'Damage',
  overstay: 'Overstay',
  payment: 'Payment',
  access: 'Access',
  other: 'Other',
}

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  open: 'warning',
  under_review: 'info',
  resolved: 'success',
  rejected: 'neutral',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function DisputeSection({
  bookingId,
  bookingStatus,
  disputes,
  viewerId,
  viewerIsHost,
}: Props) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const hasOpen = disputes.some((d) => d.status === 'open' || d.status === 'under_review')
  const canOpen = !hasOpen && ['confirmed', 'checked_in', 'completed', 'disputed'].includes(bookingStatus)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    formData.set('booking_id', bookingId)
    setPending(true)
    const result = await openDispute(formData)
    setPending(false)
    if (result.error) {
      setError(result.error)
    } else {
      setMessage(result.success ?? 'Dispute opened')
      setShowForm(false)
      router.refresh()
    }
  }

  return (
    <Card padded>
      <div className={styles.header}>
        <h2 className={styles.title}>Disputes</h2>
        {disputes.length > 0 && (
          <Badge variant="warning">{disputes.length}</Badge>
        )}
      </div>

      {disputes.length === 0 && !showForm && (
        <p className={styles.empty}>No disputes on this booking.</p>
      )}

      {disputes.map((dispute) => {
        const isMyRaised = dispute.raised_by === viewerId
        const raisedBy = isMyRaised
          ? 'You'
          : viewerIsHost
          ? 'Customer'
          : 'Host'
        return (
          <div key={dispute.id} className={styles.disputeRow}>
            <div className={styles.disputeHeader}>
              <span className={styles.disputeType}>
                {TYPE_LABELS[dispute.dispute_type] ?? dispute.dispute_type}
              </span>
              <Badge variant={STATUS_VARIANT[dispute.status] ?? 'neutral'}>
                {dispute.status.replace('_', ' ')}
              </Badge>
            </div>
            <p className={styles.meta}>
              Raised by {raisedBy} · {formatDateTime(dispute.created_at)}
            </p>
            <p className={styles.description}>{dispute.description}</p>
            {dispute.resolution_notes && (
              <div className={styles.resolution}>
                <p className={styles.resolutionLabel}>Resolution notes</p>
                <p>{dispute.resolution_notes}</p>
                {dispute.resolved_at && (
                  <p className={styles.meta}>{formatDateTime(dispute.resolved_at)}</p>
                )}
              </div>
            )}
          </div>
        )
      })}

      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}

      {canOpen && !showForm && (
        <Button variant="secondary" size="sm" onClick={() => setShowForm(true)}>
          Open a dispute
        </Button>
      )}

      {showForm && (
        <form action={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>Type</span>
            <select name="dispute_type" className={styles.select} required>
              <option value="">Select a type</option>
              <option value="damage">Damage</option>
              <option value="overstay">Overstay</option>
              <option value="payment">Payment</option>
              <option value="access">Access issue</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Description</span>
            <textarea
              name="description"
              rows={3}
              className={styles.textarea}
              placeholder="Describe what happened (at least 10 characters)"
              required
              minLength={10}
            />
          </label>
          <div className={styles.formActions}>
            <Button type="submit" disabled={pending}>
              {pending ? 'Opening...' : 'Submit dispute'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={pending}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}