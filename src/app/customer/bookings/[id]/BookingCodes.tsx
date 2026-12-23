'use client'

import { useState } from 'react'
import { generateBookingCode } from '@/lib/booking/otp-actions'
import Button from '@/components/ui/Button'
import styles from './BookingCodes.module.css'

interface Props {
  bookingId: string
  status: string
}

export default function BookingCodes({ bookingId, status }: Props) {
  const [code, setCode] = useState<string | null>(null)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<'entry' | 'exit' | null>(null)

  async function handleGenerate(purpose: 'entry' | 'exit') {
    setError(null)
    setCode(null)
    setExpiresAt(null)
    setPending(purpose)
    const result = await generateBookingCode(bookingId, purpose)
    setPending(null)
    if (result.error) {
      setError(result.error)
    } else {
      setCode(result.code ?? null)
      setExpiresAt(result.expiresAt ?? null)
    }
  }

  if (status !== 'confirmed' && status !== 'checked_in') {
    return null
  }

  return (
    <div className={styles.wrapper}>
      {status === 'confirmed' && (
        <div className={styles.section}>
          <h3 className={styles.heading}>Entry code</h3>
          <p className={styles.hint}>
            Show this code to the host or operator when you arrive. Generating a new code invalidates the previous one.
          </p>
          {code && pending === null && (
            <div className={styles.codeBox}>
              <span className={styles.code}>{code}</span>
              {expiresAt && (
                <span className={styles.expiry}>
                  Expires {new Date(expiresAt).toLocaleTimeString('en-IN', { timeStyle: 'short' })}
                </span>
              )}
            </div>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleGenerate('entry')}
            disabled={pending !== null}
          >
            {pending === 'entry' ? 'Generating...' : code ? 'Regenerate entry code' : 'Show entry code'}
          </Button>
        </div>
      )}

      {status === 'checked_in' && (
        <div className={styles.section}>
          <h3 className={styles.heading}>Exit code</h3>
          <p className={styles.hint}>
            Show this code to the host or operator when you leave.
          </p>
          {code && pending === null && (
            <div className={styles.codeBox}>
              <span className={styles.code}>{code}</span>
              {expiresAt && (
                <span className={styles.expiry}>
                  Expires {new Date(expiresAt).toLocaleTimeString('en-IN', { timeStyle: 'short' })}
                </span>
              )}
            </div>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleGenerate('exit')}
            disabled={pending !== null}
          >
            {pending === 'exit' ? 'Generating...' : code ? 'Regenerate exit code' : 'Show exit code'}
          </Button>
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}