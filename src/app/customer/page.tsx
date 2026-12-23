import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import styles from './CustomerHome.module.css'

export default async function CustomerDashboardPage() {
  const { user } = await requireRole('customer')
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone')
    .eq('id', user.id)
    .single()

  const { count: vehicleCount } = await supabase
    .from('vehicles')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: bookingCount } = await supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', user.id)

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Dashboard</h1>
        <Badge variant="info">customer</Badge>
      </div>
      <p className={styles.welcome}>
        Welcome, {profile?.full_name || user.email}
      </p>

      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Vehicles</p>
          <p className={styles.statValue}>{vehicleCount ?? 0}</p>
          <Link href="/customer/vehicles" className={styles.statLink}>
            Manage vehicles
          </Link>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Bookings</p>
          <p className={styles.statValue}>{bookingCount ?? 0}</p>
          <p className={styles.statNote}>Booking history comes in Part 22</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Phone</p>
          <p className={styles.statValueSmall}>{profile?.phone || 'Not set'}</p>
          <Link href="/customer/profile" className={styles.statLink}>
            Edit profile
          </Link>
        </Card>
      </div>

      <Card padded>
        <h2 className={styles.sectionTitle}>Get started</h2>
        <p className={styles.sectionText}>
          Add a vehicle so you can book parking when search goes live.
        </p>
        <Link href="/customer/vehicles">
          <Button>Manage vehicles</Button>
        </Link>
      </Card>
    </div>
  )
}