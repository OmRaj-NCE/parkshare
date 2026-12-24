'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { verifyBookingCode } from '@/lib/booking/otp-actions'
import Button from '@/components/ui/Button'
import styles from './HostBookingDetail.module.css'

interface Props {
  bookingId: string
  status: string
}

export default function VerifyCodeForm({ bookingId, status }: Props) {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const purpose: 'entry' | 'exit' | null =
    status === 'confirmed' ? 'entry' :
    status === 'checked_in' ? 'exit' : null

  if (!purpose) return null

    async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!purpose) return
    setError(null)
    setMessage(null)
    setPending(true)
    const result = await verifyBookingCode(bookingId, purpose, code)
    setPending(false)
    if (result.error) {
      setError(result.error)
      setCode('')
    } else {
      setMessage(result.success ?? 'Verified')
      setCode('')
      router.refresh()
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.verifyForm}>
      <h2 className={styles.sectionTitle}>
        {purpose === 'entry' ? 'Verify entry code' : 'Verify exit code'}
      </h2>
      <p className={styles.actionNote}>
        {purpose === 'entry'
          ? 'Ask the customer for their 6-digit entry code.'
          : 'Ask the customer for their 6-digit exit code.'}
      </p>
      <div className={styles.verifyRow}>
        <input
          type="text"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="000000"
          className={styles.codeInput}
          required
        />
        <Button type="submit" disabled={pending || code.length !== 6}>
          {pending ? 'Verifying...' : 'Verify'}
        </Button>
      </div>
      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </form>
  )
}