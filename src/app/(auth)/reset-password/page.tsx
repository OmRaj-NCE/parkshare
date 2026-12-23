'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function ResetPasswordPage() {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const password = formData.get('password') as string
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setError(error.message)
    } else {
      setMessage('Password updated. Redirecting to login...')
      setTimeout(() => router.push('/login'), 1500)
    }
  }

  return (
    <Card padded>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-4)' }}>
        Set a new password
      </h1>
      <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Input label="New password" name="password" type="password" required minLength={8} />
        <Button type="submit" fullWidth>Update password</Button>
      </form>
      {error && <p style={{ color: 'var(--color-danger-700)', marginTop: 'var(--space-4)' }}>{error}</p>}
      {message && <p style={{ color: 'var(--color-success-700)', marginTop: 'var(--space-4)' }}>{message}</p>}
    </Card>
  )
}