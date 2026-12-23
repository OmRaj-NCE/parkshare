import Container from '@/components/ui/Container'
import styles from './About.module.css'

export default function AboutPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>About ParkShare</h1>
        <p className={styles.lead}>
          ParkShare is a peer-to-peer and commercial parking marketplace. Our vision
          is to make unused parking spaces accessible, discoverable, and commercially
          useful by connecting parking-space owners and operators with people who
          need convenient parking.
        </p>

        <h2 className={styles.heading}>Our mission</h2>
        <p className={styles.body}>
          To simplify parking discovery and booking while helping property owners,
          residential hosts, and commercial parking operators generate additional
          income from unused parking capacity.
        </p>

        <h2 className={styles.heading}>Where we start</h2>
        <p className={styles.body}>
          Our initial market is Patna, Bihar, India. We are starting with selected
          localities rather than attempting an immediate nationwide launch. The same
          platform is designed to expand across Bihar and then India.
        </p>

        <h2 className={styles.heading}>What we are building</h2>
        <p className={styles.body}>
          ParkShare is a technology-enabled marketplace, not a parking directory.
          Customers discover, reserve, and access parking spaces. Hosts and
          businesses manage their parking inventory and monetise unused capacity.
        </p>

        <p className={styles.note}>
          ParkShare is in development. We will not claim traction, partnerships, or
          production readiness until they genuinely exist.
        </p>
      </div>
    </Container>
  )
}