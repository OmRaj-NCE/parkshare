'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createOperator } from '@/lib/operator/actions'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './OnboardingForm.module.css'

export default function OnboardingForm() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setPending(true)
    const result = await createOperator(formData)
    setPending(false)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      <Input label="Business name" name="business_name" placeholder="Patna Parking Solutions" required />
      <Input label="Contact email" name="contact_email" type="email" placeholder="contact@business.com" />
      <Input label="Contact phone" name="contact_phone" placeholder="+91 98765 43210" />
      <Button type="submit" disabled={pending}>
        {pending ? 'Creating...' : 'Create operator account'}
      </Button>
      {error && <p className={styles.error}>{error}</p>}
      <p className={styles.note}>
        Note: To create parking spaces, your account also needs the <strong>host</strong> role.
        Contact admin if you do not have it.
      </p>
    </form>
  )
}