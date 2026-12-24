'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { adminSetListingStatus } from '@/lib/admin/actions'
import Button from '@/components/ui/Button'
import styles from './ListingStatusButtons.module.css'

interface Props {
  id: string
  currentStatus: string
}

export default function ListingStatusButtons({ id, currentStatus }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function setStatus(status: 'paused' | 'rejected' | 'active') {
    let reason: string | undefined
    if (status === 'rejected') {
      const r = prompt('Reason for rejection (required):')
      if (!r) return
      reason = r
    }
    setError(null)
    setPending(true)
    const result = await adminSetListingStatus(id, status, reason)
    setPending(false)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.buttons}>
        {currentStatus === 'active' && (
          <Button variant="secondary" size="sm" disabled={pending} onClick={() => setStatus('paused')}>
            Pause
          </Button>
        )}
        {currentStatus !== 'rejected' && (
          <Button variant="danger" size="sm" disabled={pending} onClick={() => setStatus('rejected')}>
            Reject
          </Button>
        )}
        {(currentStatus === 'paused' || currentStatus === 'rejected' || currentStatus === 'draft' || currentStatus === 'pending_verification') && (
          <Button variant="primary" size="sm" disabled={pending} onClick={() => setStatus('active')}>
            Activate
          </Button>
        )}
      </div>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}