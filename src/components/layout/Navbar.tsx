import Link from 'next/link'
import { getSessionUser, getUserRoles } from '@/lib/auth/session'
import { signOut } from '@/lib/auth/actions'
import styles from './Navbar.module.css'

export default async function Navbar() {
  const user = await getSessionUser()
  const roles = user ? await getUserRoles(user.id) : []

  return (
    <nav className={styles.navbar}>
      <Link href="/" className={styles.brand}>ParkShare</Link>

      <div className={styles.links}>
        <Link href="/find-parking">Find Parking</Link>
        <Link href="/list-your-parking">List Your Parking</Link>
        <Link href="/how-it-works">How It Works</Link>
        <Link href="/for-businesses">For Businesses</Link>
      </div>

      <div className={styles.account}>
        {user ? (
          <>
            <span className={styles.email}>{user.email}</span>
            {roles.includes('customer') && <Link href="/customer">Customer</Link>}
            {roles.includes('host') && <Link href="/host">Host</Link>}
            {roles.includes('operator') && <Link href="/operator">Operator</Link>}
            {roles.includes('admin') && <Link href="/admin">Admin</Link>}
            <form action={signOut}>
              <button type="submit" className={styles.logout}>Log out</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login">Log in</Link>
            <Link href="/register" className={styles.register}>Register</Link>
          </>
        )}
      </div>
    </nav>
  )
}