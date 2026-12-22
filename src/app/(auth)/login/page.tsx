import Link from 'next/link'
import { signIn } from '@/lib/auth/actions'

export default function LoginPage() {
  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Log in to ParkShare</h1>
      <form action={signIn} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <label>
          Email
          <input name="email" type="email" required style={{ display: 'block', width: '100%', padding: '0.5rem', marginTop: '0.25rem' }} />
        </label>
        <label>
          Password
          <input name="password" type="password" required style={{ display: 'block', width: '100%', padding: '0.5rem', marginTop: '0.25rem' }} />
        </label>
        <button type="submit" style={{ padding: '0.75rem', marginTop: '0.5rem' }}>
          Log in
        </button>
      </form>
      <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
        No account? <Link href="/register">Register</Link>
      </p>
      <p style={{ fontSize: '0.875rem' }}>
        <Link href="/forgot-password">Forgot password?</Link>
      </p>
    </div>
  )
}