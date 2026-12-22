'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signUp } from '@/lib/auth/actions'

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
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Create your ParkShare account</h1>
      <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <label>
          Full name
          <input name="full_name" type="text" required style={{ display: 'block', width: '100%', padding: '0.5rem', marginTop: '0.25rem' }} />
        </label>
        <label>
          Email
          <input name="email" type="email" required style={{ display: 'block', width: '100%', padding: '0.5rem', marginTop: '0.25rem' }} />
        </label>
        <label>
          Password
          <input name="password" type="password" required minLength={8} style={{ display: 'block', width: '100%', padding: '0.5rem', marginTop: '0.25rem' }} />
        </label>
        <button type="submit" style={{ padding: '0.75rem', marginTop: '0.5rem' }}>
          Register
        </button>
      </form>
      {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
      {message && <p style={{ color: 'green', marginTop: '1rem' }}>{message}</p>}
      <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </div>
  )
}