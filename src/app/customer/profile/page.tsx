import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import ProfileForm from './ProfileForm'
import styles from './Profile.module.css'

export default async function ProfilePage() {
  const { user } = await requireRole('customer')
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone, avatar_url')
    .eq('id', user.id)
    .single()

  return (
    <div>
      <h1 className={styles.title}>Profile</h1>
      <p className={styles.lead}>Your account details.</p>
      <Card padded>
        <p className={styles.emailRow}>
          <span className={styles.label}>Email</span>
          <span>{user.email}</span>
        </p>
        <p className={styles.emailNote}>
          Email is managed by Supabase Auth and cannot be changed here.
        </p>
        <ProfileForm
          fullName={profile?.full_name ?? ''}
          phone={profile?.phone ?? ''}
        />
      </Card>
    </div>
  )
}