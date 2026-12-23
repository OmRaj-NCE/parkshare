import Link from 'next/link'
import { signIn } from '@/lib/auth/actions'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function LoginPage() {
  return (
    <Card padded>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-4)' }}>
        Log in to ParkShare
      </h1>
      <form action={signIn} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Input label="Email" name="email" type="email" required />
        <Input label="Password" name="password" type="password" required />
        <Button type="submit" fullWidth>Log in</Button>
      </form>
      <p style={{ marginTop: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
        No account? <Link href="/register">Register</Link>
      </p>
      <p style={{ fontSize: 'var(--text-sm)' }}>
        <Link href="/forgot-password">Forgot password?</Link>
      </p>
    </Card>
  )
}