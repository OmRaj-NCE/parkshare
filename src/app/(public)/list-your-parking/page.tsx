import Link from 'next/link'
import Container from '@/components/ui/Container'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import styles from './ListYourParking.module.css'

export default function ListYourParkingPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>List your parking space</h1>
        <p className={styles.lead}>
          Turn unused parking capacity into income. List a private slot, garage, or
          commercial facility on ParkShare.
        </p>
        <div className={styles.grid}>
          <Card padded>
            <h2 className={styles.heading}>Residential hosts</h2>
            <p className={styles.body}>
              Independent house parking, private garages, and unused residential
              slots. Set your availability and pricing.
            </p>
          </Card>
          <Card padded>
            <h2 className={styles.heading}>Commercial operators</h2>
            <p className={styles.body}>
              Shopping complexes, office buildings, hotels, restaurants, hospitals,
              and event venues with multiple slots and staff accounts.
            </p>
          </Card>
        </div>
        <Card padded>
          <h2 className={styles.heading}>Host onboarding is coming soon</h2>
          <p className={styles.body}>
            Host onboarding — identity verification, ownership details, and listing
            creation — is part of the next development phase. Create an account to
            be ready.
          </p>
          <Link href="/register">
            <Button>Create an account</Button>
          </Link>
        </Card>
      </div>
    </Container>
  )
}