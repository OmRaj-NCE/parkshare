import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import Container from '@/components/ui/Container'
import styles from './AdminLayout.module.css'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole('admin')

  return (
    <Container>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <p className={styles.sidebarHeading}>Admin</p>
          <nav className={styles.nav}>
            <Link href="/admin">Overview</Link>
            <Link href="/admin/users">Users</Link>
            <Link href="/admin/listings">Listings</Link>
            <Link href="/admin/operators">Operators</Link>
            <Link href="/admin/bookings">Bookings</Link>
            <Link href="/admin/payments">Payments</Link>
            <Link href="/admin/disputes">Disputes</Link>
            <Link href="/admin/support-tickets">Support tickets</Link>
            <Link href="/admin/audit-logs">Audit logs</Link>
            <Link href="/admin/settings">Settings</Link>
          </nav>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </Container>
  )
}