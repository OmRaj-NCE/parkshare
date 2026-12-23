'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signUp } from '@/lib/auth/actions'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function RegisterPage() {
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const result = await signUp(formData)
    if (result.error) {
      setError(result.error)
    } else {
      setMessage(result.success ?? null)
    }
  }

  return (
    <Card padded>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-4)' }}>
        Create your ParkShare account
      </h1>
      <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Input label="Full name" name="full_name" type="text" required />
        <Input label="Email" name="email" type="email" required />
        <Input label="Password" name="password" type="password" required minLength={8} />
        <Button type="submit" fullWidth>Register</Button>
      </form>
      {error && <p style={{ color: 'var(--color-danger-700)', marginTop: 'var(--space-4)' }}>{error}</p>}
      {message && <p style={{ color: 'var(--color-success-700)', marginTop: 'var(--space-4)' }}>{message}</p>}
      <p style={{ marginTop: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </Card>
  )
}