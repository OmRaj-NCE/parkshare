import Link from 'next/link'
import Container from '@/components/ui/Container'
import styles from './PublicLayout.module.css'

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.content}>{children}</div>
      <footer className={styles.footer}>
        <Container>
          <div className={styles.footerGrid}>
            <div>
              <p className={styles.footerBrand}>ParkShare</p>
              <p className={styles.footerTagline}>Your Space. Someone&apos;s Parking.</p>
              <p className={styles.footerNote}>Patna, Bihar, India</p>
            </div>
            <div>
              <p className={styles.footerHeading}>Platform</p>
              <Link href="/find-parking">Find Parking</Link>
              <Link href="/list-your-parking">List Your Parking</Link>
              <Link href="/how-it-works">How It Works</Link>
              <Link href="/for-businesses">For Businesses</Link>
            </div>
            <div>
              <p className={styles.footerHeading}>Company</p>
              <Link href="/about">About Us</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/faq">FAQ</Link>
            </div>
            <div>
              <p className={styles.footerHeading}>Legal</p>
              <Link href="/terms">Terms &amp; Conditions</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/refund-policy">Cancellation &amp; Refund Policy</Link>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <p>&copy; {new Date().getFullYear()} ParkShare. All rights reserved.</p>
            <p>Draft legal pages — pending professional review.</p>
          </div>
        </Container>
      </footer>
    </div>
  )
}