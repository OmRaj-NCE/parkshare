'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { initiateTestPayment } from '@/lib/payment/actions'
import { cancelBooking } from '@/lib/booking/actions'
import Button from '@/components/ui/Button'
import styles from './BookingDetail.module.css'

interface Props {
  bookingId: string
  status: string
}

export default function BookingActions({ bookingId, status }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function handlePay() {
    setError(null)
    setMessage(null)
    setPending(true)
    const result = await initiateTestPayment(bookingId)
    setPending(false)
    if (result.error) setError(result.error)
    else {
      setMessage(result.success ?? 'Payment completed')
      router.refresh()
    }
  }

  async function handleCancel() {
    if (!confirm('Cancel this booking?')) return
    setError(null)
    setPending(true)
    const result = await cancelBooking(bookingId)
    setPending(false)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  if (!['awaiting_payment', 'pending_host_approval', 'confirmed'].includes(status)) {
    return null
  }

  return (
    <div className={styles.actions}>
      {status === 'awaiting_payment' && (
        <Button onClick={handlePay} disabled={pending}>
          {pending ? 'Processing payment...' : 'Pay now (test mode)'}
        </Button>
      )}
      {status === 'awaiting_payment' && (
        <p className={styles.testModeNote}>
          This is a simulated payment. No real money is charged.
        </p>
      )}
      {['pending_host_approval', 'awaiting_payment', 'confirmed'].includes(status) && (
        <Button variant="danger" onClick={handleCancel} disabled={pending}>
          Cancel booking
        </Button>
      )}
      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}