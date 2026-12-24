import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import Container from '@/components/ui/Container'
import styles from './OperatorLayout.module.css'

export default async function OperatorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole('operator')
  const context = await getOperatorContext()

  // No operator record yet — must onboard first, except on the onboarding page itself
  // The onboarding page is at /operator/onboarding; but we cannot know the path here,
  // so we let the page itself handle the redirect.
  return (
    <Container>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <p className={styles.sidebarHeading}>Operator</p>
          {context && (
            <p className={styles.operatorName}>{context.operator.business_name}</p>
          )}
          <nav className={styles.nav}>
            <Link href="/operator">Overview</Link>
            <Link href="/operator/facilities">Facilities</Link>
            <Link href="/operator/bookings">Bookings</Link>
            <Link href="/operator/staff">Staff</Link>
            <Link href="/operator/revenue">Revenue</Link>
          </nav>
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </Container>
  )
}