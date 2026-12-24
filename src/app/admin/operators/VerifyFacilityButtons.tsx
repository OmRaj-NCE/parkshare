'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { adminVerifyFacility } from '@/lib/admin/actions'
import Button from '@/components/ui/Button'
import styles from './VerifyFacilityButtons.module.css'

interface Props {
  facilityId: string
  currentStatus: string
}

export default function VerifyFacilityButtons({ facilityId, currentStatus }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function setStatus(status: 'verified' | 'rejected') {
    setError(null)
    setPending(true)
    const result = await adminVerifyFacility(facilityId, status)
    setPending(false)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.buttons}>
        {currentStatus !== 'verified' && (
          <Button variant="primary" size="sm" disabled={pending} onClick={() => setStatus('verified')}>
            Verify
          </Button>
        )}
        {currentStatus !== 'rejected' && (
          <Button variant="danger" size="sm" disabled={pending} onClick={() => setStatus('rejected')}>
            Reject
          </Button>
        )}
      </div>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}