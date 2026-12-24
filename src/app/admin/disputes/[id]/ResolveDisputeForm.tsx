'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { resolveDispute } from '@/lib/dispute/actions'
import Button from '@/components/ui/Button'
import styles from './DisputeDetail.module.css'

interface Props {
  disputeId: string
}

export default function ResolveDisputeForm({ disputeId }: Props) {
  const router = useRouter()
  const [outcome, setOutcome] = useState<'refund_customer' | 'release_to_host' | 'reject_dispute' | ''>('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!outcome) {
      setError('Select an outcome')
      return
    }
    setError(null)
    setMessage(null)
    setPending(true)
    const result = await resolveDispute(disputeId, outcome, notes)
    setPending(false)
    if (result.error) {
      setError(result.error)
    } else {
      setMessage(result.success ?? 'Resolved')
      router.refresh()
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <h2 className={styles.sectionTitle}>Resolve dispute</h2>

      <div className={styles.options}>
        <label className={styles.option}>
          <input
            type="radio"
            name="outcome"
            value="refund_customer"
            checked={outcome === 'refund_customer'}
            onChange={() => setOutcome('refund_customer')}
          />
          <div>
            <p className={styles.optionTitle}>Refund customer</p>
            <p className={styles.optionDesc}>
              Record a refund in payments. If the booking is disputed, it becomes cancelled.
            </p>
          </div>
        </label>

        <label className={styles.option}>
          <input
            type="radio"
            name="outcome"
            value="release_to_host"
            checked={outcome === 'release_to_host'}
            onChange={() => setOutcome('release_to_host')}
          />
          <div>
            <p className={styles.optionTitle}>Release to host</p>
            <p className={styles.optionDesc}>
              No refund. If the booking is disputed, it becomes completed.
            </p>
          </div>
        </label>

        <label className={styles.option}>
          <input
            type="radio"
            name="outcome"
            value="reject_dispute"
            checked={outcome === 'reject_dispute'}
            onChange={() => setOutcome('reject_dispute')}
          />
          <div>
            <p className={styles.optionTitle}>Reject dispute</p>
            <p className={styles.optionDesc}>
              Dispute is marked rejected. If the booking is disputed, it becomes completed.
            </p>
          </div>
        </label>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>Resolution notes</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className={styles.textarea}
          placeholder="Explain the decision (at least 5 characters)"
          required
          minLength={5}
        />
      </label>

      <Button type="submit" disabled={pending || !outcome}>
        {pending ? 'Resolving...' : 'Resolve dispute'}
      </Button>

      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </form>
  )
}