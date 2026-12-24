'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signIn } from '@/lib/auth/actions'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setPending(true)
    const result = await signIn(formData)
    // If signIn succeeds it calls redirect() which throws — so if we
    // reach this line, it returned { error }.
    setPending(false)
    if (result && 'error' in result) setError(result.error)
  }

  return (
    <Card padded>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-4)' }}>
        Log in to ParkShare
      </h1>
      <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Input label="Email" name="email" type="email" required />
        <Input label="Password" name="password" type="password" required />
        <Button type="submit" fullWidth disabled={pending}>
          {pending ? 'Logging in...' : 'Log in'}
        </Button>
      </form>
      {error && <p style={{ color: 'var(--color-danger-700)', marginTop: 'var(--space-4)' }}>{error}</p>}
      <p style={{ marginTop: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
        No account? <Link href="/register">Register</Link>
      </p>
      <p style={{ fontSize: 'var(--text-sm)' }}>
        <Link href="/forgot-password">Forgot password?</Link>
      </p>
    </Card>
  )
}