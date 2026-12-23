import Container from '@/components/ui/Container'
import styles from '@/styles/legal.module.css'

export default function TermsPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>Terms and Conditions</h1>
        <p className={styles.draft}>
          DRAFT — This page is a placeholder. It must be reviewed by an Indian
          lawyer before ParkShare accepts real customers or payments.
        </p>
        <h2 className={styles.heading}>1. About ParkShare</h2>
        <p className={styles.body}>
          ParkShare is a technology platform that connects parking-space hosts and
          commercial operators with customers seeking parking. ParkShare is a
          marketplace; it does not own or operate the parking spaces listed on the
          platform.
        </p>
        <h2 className={styles.heading}>2. Accounts</h2>
        <p className={styles.body}>
          You must provide accurate information when creating an account. Hosts and
          operators must complete verification before listings go live.
        </p>
        <h2 className={styles.heading}>3. Bookings and payments</h2>
        <p className={styles.body}>
          Bookings are subject to availability and host approval where applicable.
          Payment terms, platform commission, and refund rules will be set out here
          in the final version.
        </p>
        <h2 className={styles.heading}>4. Host responsibilities</h2>
        <p className={styles.body}>
          Hosts must have the right to list the parking space, including any
          required apartment or society permissions. Hosts must describe vehicle
          restrictions and access conditions accurately.
        </p>
        <h2 className={styles.heading}>5. Customer responsibilities</h2>
        <p className={styles.body}>
          Customers must use the parking space only for the booked duration and
          vehicle, follow access conditions, and complete exit verification.
        </p>
        <h2 className={styles.heading}>6. Disputes</h2>
        <p className={styles.body}>
          Damage, overstay, and payment disputes are handled through the platform
          dispute process. Specific liability rules require legal review.
        </p>
        <p className={styles.note}>
          Items requiring professional review: liability for damage or theft,
          insurance arrangements (none are currently promised), overstay charges,
          tax treatment, and applicable Indian consumer-protection requirements.
        </p>
      </div>
    </Container>
  )
}