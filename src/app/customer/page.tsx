import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { signOut } from '@/lib/auth/actions'

export default async function CustomerDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone')
    .eq('id', user.id)
    .single()

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.5rem' }}>Customer Dashboard</h1>
      <p style={{ marginTop: '1rem' }}>
        Welcome, {profile?.full_name || user.email}
      </p>
      <p style={{ fontSize: '0.875rem', color: '#666' }}>
        This is a placeholder. The full customer dashboard comes in Part 13.
      </p>
      <form action={signOut} style={{ marginTop: '1.5rem' }}>
        <button type="submit" style={{ padding: '0.5rem 1rem' }}>
          Log out
        </button>
      </form>
    </div>
  )
}