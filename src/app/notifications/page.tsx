import { requireAuth } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Container from '@/components/ui/Container'
import Card from '@/components/ui/Card'
import NotificationList from '@/components/notifications/NotificationList'
import styles from './Notifications.module.css'

export default async function NotificationsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const { data: notifications } = await supabase
    .from('notifications')
    .select('id, type, title, body, data, read_at, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100)

  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>Notifications</h1>
        <Card padded>
          <NotificationList notifications={notifications ?? []} />
        </Card>
      </div>
    </Container>
  )
}