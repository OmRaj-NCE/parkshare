'use client'

import { useState } from 'react'
import { updateProfile } from '@/lib/auth/profile-actions'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './ProfileForm.module.css'

interface Props {
  fullName: string
  phone: string
}

export default function ProfileForm({ fullName, phone }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const result = await updateProfile(formData)
    if (result.error) setError(result.error)
    else setMessage(result.success ?? null)
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      <Input label="Full name" name="full_name" defaultValue={fullName} required />
      <Input
        label="Phone"
        name="phone"
        defaultValue={phone}
        placeholder="+91 98765 43210"
      />
      <div className={styles.actions}>
        <Button type="submit">Save changes</Button>
        {error && <span className={styles.error}>{error}</span>}
        {message && <span className={styles.success}>{message}</span>}
      </div>
    </form>
  )
}