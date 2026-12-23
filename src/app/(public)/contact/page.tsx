import Container from '@/components/ui/Container'
import Card from '@/components/ui/Card'
import styles from './Contact.module.css'

export default function ContactPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>Contact</h1>
        <p className={styles.lead}>
          Have a question about ParkShare? We are building the platform now and
          welcome early feedback from drivers, hosts, and commercial operators in
          Patna.
        </p>
        <Card padded>
          <h2 className={styles.heading}>Support</h2>
          <p className={styles.body}>
            Support ticketing will be available inside the app after login. For
            now, reach us at the contact details below.
          </p>
          <p className={styles.detail}>Email: <em>support email to be configured</em></p>
          <p className={styles.detail}>Location: Patna, Bihar, India</p>
        </Card>
      </div>
    </Container>
  )
}