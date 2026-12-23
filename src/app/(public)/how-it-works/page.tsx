import Container from '@/components/ui/Container'
import Card from '@/components/ui/Card'
import styles from './HowItWorks.module.css'

export default function HowItWorksPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>How ParkShare works</h1>
        <p className={styles.lead}>
          ParkShare is a parking marketplace. Hosts list available spaces, customers
          book them, and the platform handles availability, verification, and payment
          records.
        </p>

        <h2 className={styles.heading}>For customers</h2>
        <div className={styles.grid}>
          <Card padded>
            <h3>1. Search</h3>
            <p>Find parking by locality, vehicle type, booking duration, and price.</p>
          </Card>
          <Card padded>
            <h3>2. Choose</h3>
            <p>View listing details, photos, pricing, and availability before you book.</p>
          </Card>
          <Card padded>
            <h3>3. Book</h3>
            <p>Instant booking confirms immediately after payment. Manual booking waits for host approval.</p>
          </Card>
          <Card padded>
            <h3>4. Enter and exit</h3>
            <p>Use your entry code when you arrive. Use your exit code when you leave.</p>
          </Card>
        </div>

        <h2 className={styles.heading}>For hosts</h2>
        <div className={styles.grid}>
          <Card padded>
            <h3>1. Register and verify</h3>
            <p>Create an account and complete host onboarding with identity and ownership details.</p>
          </Card>
          <Card padded>
            <h3>2. List your space</h3>
            <p>Add photos, location, vehicle restrictions, pricing, and availability.</p>
          </Card>
          <Card padded>
            <h3>3. Manage bookings</h3>
            <p>Choose instant or manual approval. Approve or reject requests, verify entry and exit codes.</p>
          </Card>
          <Card padded>
            <h3>4. Get paid</h3>
            <p>See your earnings and transaction history. Platform commission is shown transparently.</p>
          </Card>
        </div>

        <h2 className={styles.heading}>For commercial operators</h2>
        <p className={styles.body}>
          Businesses managing multiple slots get a separate dashboard: facility
          registration, slot management, staff accounts with permissions, and
          facility-level revenue reporting.
        </p>

        <h2 className={styles.heading}>What ParkShare is not</h2>
        <p className={styles.body}>
          ParkShare is not a parking directory. It is a booking marketplace with a
          real booking lifecycle, entry and exit verification, and a transparent
          payment record. Entry codes are verified in the app by the host or
          operator — they are not automatic gate controls in the initial version.
        </p>
      </div>
    </Container>
  )
}