'use client'

import { useState } from 'react'
import Link from 'next/link'
import { setListingStatus, deleteParkingSpace } from '@/lib/parking/actions'
import Button from '@/components/ui/Button'
import styles from './ListingActions.module.css'

interface Props {
  id: string
  status: string
}

export default function ListingActions({ id, status }: Props) {
  const [pending, setPending] = useState(false)

  async function handleStatus(next: 'active' | 'paused' | 'draft') {
    setPending(true)
    await setListingStatus(id, next)
    setPending(false)
  }

  async function handleDelete() {
    if (!confirm('Delete this listing? This cannot be undone.')) return
    setPending(true)
    const result = await deleteParkingSpace(id)
    setPending(false)
    if (result.error) alert(result.error)
  }

  return (
    <div className={styles.actions}>
      <Link href={`/host/listings/${id}`}>
        <Button variant="secondary" size="sm">Edit</Button>
      </Link>
      {status === 'active' ? (
        <Button variant="secondary" size="sm" onClick={() => handleStatus('paused')} disabled={pending}>
          Pause
        </Button>
      ) : (
        <Button variant="primary" size="sm" onClick={() => handleStatus('active')} disabled={pending}>
          Activate
        </Button>
      )}
      <Button variant="danger" size="sm" onClick={handleDelete} disabled={pending}>
        Delete
      </Button>
    </div>
  )
}