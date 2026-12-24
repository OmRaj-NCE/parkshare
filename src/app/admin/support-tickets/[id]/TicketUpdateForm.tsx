'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateSupportTicket } from '@/lib/support/actions'
import Button from '@/components/ui/Button'
import styles from './TicketUpdateForm.module.css'

interface Props {
  ticketId: string
  status: string
  priority: string
  assignedTo: string
}

export default function TicketUpdateForm({ ticketId, status, priority, assignedTo }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    formData.set('id', ticketId)
    setPending(true)
    const result = await updateSupportTicket(formData)
    setPending(false)
    if (result.error) {
      setError(result.error)
    } else {
      setMessage(result.success ?? 'Updated')
      router.refresh()
    }
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>Status</span>
        <select name="status" className={styles.select} defaultValue={status}>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Priority</span>
        <select name="priority" className={styles.select} defaultValue={priority}>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Assigned to (user UUID, optional)</span>
        <input
          name="assigned_to"
          type="text"
          className={styles.input}
          defaultValue={assignedTo}
          placeholder="Leave blank to unassign"
        />
      </label>
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving...' : 'Save changes'}
      </Button>
      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </form>
  )
}