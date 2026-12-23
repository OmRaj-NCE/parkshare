'use client'

import { useState } from 'react'
import Link from 'next/link'
import { requestPasswordReset } from '@/lib/auth/actions'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const result = await requestPasswordReset(formData)
    if (result.error) setError(result.error)
    else setMessage(result.success ?? null)
  }

  return (
    <Card padded>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-4)' }}>
        Reset your password
      </h1>
      <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Input label="Email" name="email" type="email" required />
        <Button type="submit" fullWidth>Send reset link</Button>
      </form>
      {error && <p style={{ color: 'var(--color-danger-700)', marginTop: 'var(--space-4)' }}>{error}</p>}
      {message && <p style={{ color: 'var(--color-success-700)', marginTop: 'var(--space-4)' }}>{message}</p>}
      <p style={{ marginTop: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
        <Link href="/login">Back to login</Link>
      </p>
    </Card>
  )
}