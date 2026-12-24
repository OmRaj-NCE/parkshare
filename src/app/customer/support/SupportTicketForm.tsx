'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createSupportTicket } from '@/lib/support/actions'
import Button from '@/components/ui/Button'
import styles from './SupportTicketForm.module.css'

export default function SupportTicketForm() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    setPending(true)
    const result = await createSupportTicket(formData)
    setPending(false)
    if (result.error) {
      setError(result.error)
    } else {
      setMessage(result.success ?? 'Ticket created')
      router.refresh()
      // Reset the form
      const form = document.getElementById('support-ticket-form') as HTMLFormElement | null
      form?.reset()
    }
  }

  return (
    <form id="support-ticket-form" action={handleSubmit} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>Subject</span>
        <input name="subject" type="text" className={styles.input} required placeholder="Brief summary of the issue" />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Description</span>
        <textarea
          name="description"
          rows={4}
          className={styles.textarea}
          required
          minLength={10}
          placeholder="Describe the issue (at least 10 characters)"
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Priority</span>
        <select name="priority" className={styles.select} defaultValue="normal">
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </label>
      <Button type="submit" disabled={pending}>
        {pending ? 'Submitting...' : 'Submit ticket'}
      </Button>
      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </form>
  )
}