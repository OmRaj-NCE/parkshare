import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import styles from './HostHome.module.css'

export default async function HostDashboardPage() {
  const { user } = await requireRole('host')
  const supabase = await createClient()

  const { count: totalListings } = await supabase
    .from('parking_spaces')
    .select('id', { count: 'exact', head: true })
    .eq('host_id', user.id)

  const { count: activeListings } = await supabase
    .from('parking_spaces')
    .select('id', { count: 'exact', head: true })
    .eq('host_id', user.id)
    .eq('status', 'active')

  const { count: bookingCount } = await supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .in('parking_space_id',
      (await supabase.from('parking_spaces').select('id').eq('host_id', user.id)).data?.map((s) => s.id) ?? []
    )

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Host Overview</h1>
        <Badge variant="success">host</Badge>
      </div>
      <p className={styles.welcome}>Welcome, {user.email}</p>

      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Total listings</p>
          <p className={styles.statValue}>{totalListings ?? 0}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Active listings</p>
          <p className={styles.statValue}>{activeListings ?? 0}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Bookings</p>
          <p className={styles.statValue}>{bookingCount ?? 0}</p>
        </Card>
      </div>

      <Card padded>
        <h2 className={styles.sectionTitle}>Get started</h2>
        <p className={styles.sectionText}>
          Create your first listing to start receiving booking requests.
        </p>
        <Link href="/host/listings/new">
          <Button>Create a listing</Button>
        </Link>
      </Card>
    </div>
  )
}