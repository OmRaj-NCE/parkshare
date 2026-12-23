import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import Container from '@/components/ui/Container'
import styles from './HostLayout.module.css'

export default async function HostLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole('host')

  return (
    <Container>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <p className={styles.sidebarHeading}>Host</p>
          <nav className={styles.nav}>
  <Link href="/host">Overview</Link>
  <Link href="/host/listings">My Listings</Link>
  <Link href="/host/listings/new">Create Listing</Link>
  <Link href="/host/bookings">Booking Requests</Link>
  <Link href="/host/earnings">Earnings</Link>
</nav>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </Container>
  )
}