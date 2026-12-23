'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { approveBooking, rejectBooking, cancelBooking } from '@/lib/booking/actions'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import styles from './HostBookingDetail.module.css'

interface Props {
  bookingId: string
  status: string
}

export default function HostBookingActions({ bookingId, status }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function run(action: () => Promise<{ error?: string; success?: string }>) {
    setError(null)
    setPending(true)
    const result = await action()
    setPending(false)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  if (status === 'pending_host_approval') {
    return (
      <Card padded className={styles.actionsCard}>
        <h2 className={styles.sectionTitle}>Action required</h2>
        <p className={styles.actionNote}>
          This customer is waiting for your approval. If you approve, they will have a limited window to complete payment.
        </p>
        <div className={styles.actions}>
          <Button onClick={() => run(() => approveBooking(bookingId))} disabled={pending}>
            {pending ? 'Working...' : 'Approve'}
          </Button>
          <Button variant="danger" onClick={() => run(() => rejectBooking(bookingId))} disabled={pending}>
            Reject
          </Button>
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </Card>
    )
  }

  if (['awaiting_payment', 'confirmed'].includes(status)) {
    return (
      <Card padded className={styles.actionsCard}>
        <h2 className={styles.sectionTitle}>Manage booking</h2>
        <div className={styles.actions}>
          <Button variant="danger" onClick={() => {
            if (confirm('Cancel this booking?')) {
              run(() => cancelBooking(bookingId))
            }
          }} disabled={pending}>
            Cancel booking
          </Button>
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </Card>
    )
  }

  return null
}