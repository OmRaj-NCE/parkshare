import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import Container from '@/components/ui/Container'
import styles from './CustomerLayout.module.css'

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole('customer')

  return (
    <Container>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <p className={styles.sidebarHeading}>Customer</p>
          <nav className={styles.nav}>
  <Link href="/customer">Dashboard</Link>
  <Link href="/customer/vehicles">My Vehicles</Link>
  <Link href="/customer/bookings">My Bookings</Link>
  <Link href="/customer/support">Support</Link>
  <Link href="/customer/profile">Profile</Link>
</nav>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </Container>
  )
}