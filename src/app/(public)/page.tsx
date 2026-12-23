import Link from 'next/link'
import Container from '@/components/ui/Container'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import styles from './Home.module.css'

export default function HomePage() {
  return (
    <>
      <section className={styles.hero}>
        <Container>
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>
              Your Space. Someone&apos;s Parking.
            </h1>
            <p className={styles.heroSubtitle}>
              ParkShare connects people who need parking with hosts who have unused
              space. Discover, reserve, and access parking in Patna — and help
              property owners earn from capacity that would otherwise sit idle.
            </p>
            <div className={styles.heroActions}>
              <Link href="/find-parking">
                <Button size="lg">Find Parking</Button>
              </Link>
              <Link href="/list-your-parking">
                <Button size="lg" variant="secondary">List Your Parking</Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className={styles.section}>
        <Container>
          <h2 className={styles.sectionTitle}>How ParkShare works</h2>
          <div className={styles.steps}>
            <Card padded>
              <p className={styles.stepNumber}>1</p>
              <h3 className={styles.stepTitle}>Search</h3>
              <p className={styles.stepText}>
                Find parking by locality, vehicle type, duration, and price.
              </p>
            </Card>
            <Card padded>
              <p className={styles.stepNumber}>2</p>
              <h3 className={styles.stepTitle}>Reserve</h3>
              <p className={styles.stepText}>
                Book instantly or request host approval. Pay securely through the
                platform.
              </p>
            </Card>
            <Card padded>
              <p className={styles.stepNumber}>3</p>
              <h3 className={styles.stepTitle}>Park</h3>
              <p className={styles.stepText}>
                Use your entry code when you arrive and your exit code when you
                leave. Both sides get a clear record.
              </p>
            </Card>
          </div>
        </Container>
      </section>

      <section className={styles.sectionAlt}>
        <Container>
          <div className={styles.twoColumn}>
            <div>
              <h2 className={styles.sectionTitle}>For drivers</h2>
              <p className={styles.bodyText}>
                Stop circling the block. ParkShare shows available residential and
                commercial parking near you, with clear pricing and a booking record
                you can trust.
              </p>
              <Link href="/find-parking">
                <Button>Find Parking</Button>
              </Link>
            </div>
            <div>
              <h2 className={styles.sectionTitle}>For hosts and businesses</h2>
              <p className={styles.bodyText}>
                Turn unused parking capacity into income. List a private slot, or
                manage a commercial facility with multiple slots and staff accounts.
              </p>
              <Link href="/list-your-parking">
                <Button variant="secondary">List Your Parking</Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className={styles.section}>
        <Container>
          <div className={styles.cta}>
            <h2 className={styles.sectionTitle}>Built for Patna, designed to scale</h2>
            <p className={styles.bodyText}>
              ParkShare starts with selected localities in Patna. The same platform
              is designed to expand across Bihar and India.
            </p>
            <Link href="/how-it-works">
              <Button variant="ghost">Learn how it works</Button>
            </Link>
          </div>
        </Container>
      </section>
    </>
  )
}