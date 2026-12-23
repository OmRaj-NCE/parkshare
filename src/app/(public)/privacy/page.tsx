import Container from '@/components/ui/Container'
import styles from '@/styles/legal.module.css'

export default function PrivacyPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>Privacy Policy</h1>
        <p className={styles.draft}>
          DRAFT — This page is a placeholder. It must be reviewed by an Indian
          lawyer and aligned with applicable data-protection law before launch.
        </p>
        <h2 className={styles.heading}>1. Information we collect</h2>
        <p className={styles.body}>
          Account information (name, email, phone), vehicle details, booking
          records, and the information hosts provide during verification.
        </p>
        <h2 className={styles.heading}>2. Location privacy</h2>
        <p className={styles.body}>
          Before a booking is confirmed, customers see only an approximate location.
          The exact access address is disclosed only after confirmation, and only
          the information needed for access.
        </p>
        <h2 className={styles.heading}>3. How we use information</h2>
        <p className={styles.body}>
          To operate the marketplace: matching customers with parking, processing
          bookings and payments, verification, support, and platform analytics.
        </p>
        <h2 className={styles.heading}>4. Security</h2>
        <p className={styles.body}>
          We use row-level security, hashed verification codes, and server-side
          authorization. No system is perfectly secure; we will describe incident
          response and breach-notification procedures in the final version.
        </p>
        <h2 className={styles.heading}>5. Data retention and deletion</h2>
        <p className={styles.body}>
          Retention periods, deletion requests, and account closure procedures will
          be specified here in the final version.
        </p>
        <p className={styles.note}>
          Items requiring professional review: data-protection compliance, retention
          periods, consent mechanisms, and cross-border data handling.
        </p>
      </div>
    </Container>
  )
}