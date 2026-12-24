import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import styles from './AdminHome.module.css'

export default async function AdminDashboardPage() {
  const { user } = await requireRole('admin')
  const supabase = await createClient()

  const [
    { count: totalUsers },
    { count: totalHosts },
    { count: totalOperators },
    { count: activeListings },
    { count: totalBookings },
    { count: completedBookings },
    { count: openDisputes },
    { count: openTickets },
  ] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'host'),
    supabase.from('operators').select('id', { count: 'exact', head: true }),
    supabase.from('parking_spaces').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('bookings').select('id', { count: 'exact', head: true }),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
    supabase.from('disputes').select('id', { count: 'exact', head: true }).in('status', ['open', 'under_review']),
    supabase.from('support_tickets').select('id', { count: 'exact', head: true }).in('status', ['open', 'in_progress']),
  ])

  const { data: completedForRevenue } = await supabase
    .from('bookings')
    .select('booking_value, platform_commission, host_earnings')
    .eq('status', 'completed')

  const grossBookingValue = (completedForRevenue ?? []).reduce(
    (sum, b) => sum + Number(b.booking_value), 0
  )
  const platformRevenue = (completedForRevenue ?? []).reduce(
    (sum, b) => sum + Number(b.platform_commission), 0
  )
  const hostEarnings = (completedForRevenue ?? []).reduce(
    (sum, b) => sum + Number(b.host_earnings), 0
  )

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Admin Overview</h1>
        <Badge variant="danger">admin</Badge>
      </div>
      <p className={styles.welcome}>Signed in as {user.email}</p>

      <h2 className={styles.sectionTitle}>Marketplace</h2>
      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Users</p>
          <p className={styles.statValue}>{totalUsers ?? 0}</p>
          <Link href="/admin/users" className={styles.statLink}>Manage users</Link>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Hosts</p>
          <p className={styles.statValue}>{totalHosts ?? 0}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Operators</p>
          <p className={styles.statValue}>{totalOperators ?? 0}</p>
          <Link href="/admin/operators" className={styles.statLink}>Verify operators</Link>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Active listings</p>
          <p className={styles.statValue}>{activeListings ?? 0}</p>
          <Link href="/admin/listings" className={styles.statLink}>View listings</Link>
        </Card>
      </div>

      <h2 className={styles.sectionTitle}>Bookings and revenue</h2>
      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Total bookings</p>
          <p className={styles.statValue}>{totalBookings ?? 0}</p>
          <Link href="/admin/bookings" className={styles.statLink}>View bookings</Link>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Completed bookings</p>
          <p className={styles.statValue}>{completedBookings ?? 0}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Gross booking value</p>
          <p className={styles.statValueSmall}>₹{grossBookingValue.toFixed(2)}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Platform commission</p>
          <p className={styles.statValueSmall}>₹{platformRevenue.toFixed(2)}</p>
        </Card>
      </div>
      <p className={styles.revenueNote}>
        Host earnings (completed bookings): ₹{hostEarnings.toFixed(2)}
      </p>

      <h2 className={styles.sectionTitle}>Needs attention</h2>
      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Open disputes</p>
          <p className={styles.statValue}>{openDisputes ?? 0}</p>
          <Link href="/admin/disputes" className={styles.statLink}>Review disputes</Link>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Open support tickets</p>
          <p className={styles.statValue}>{openTickets ?? 0}</p>
          <Link href="/admin/support-tickets" className={styles.statLink}>View tickets</Link>
        </Card>
      </div>

      <Card padded>
        <h2 className={styles.sectionTitle}>Quick links</h2>
        <div className={styles.quickLinks}>
          <Link href="/admin/payments"><Button variant="secondary" size="sm">Payments</Button></Link>
          <Link href="/admin/audit-logs"><Button variant="secondary" size="sm">Audit logs</Button></Link>
          <Link href="/admin/settings"><Button variant="secondary" size="sm">Settings</Button></Link>
        </div>
      </Card>
    </div>
  )
}