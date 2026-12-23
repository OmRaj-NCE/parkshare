import Link from 'next/link'
import Container from '@/components/ui/Container'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import styles from './ForBusinesses.module.css'

export default function ForBusinessesPage() {
  return (
    <Container>
      <div className={styles.page}>
        <h1 className={styles.title}>ParkShare for businesses</h1>
        <p className={styles.lead}>
          Commercial parking operators get a dedicated dashboard for facilities,
          multiple slots, staff accounts, and revenue reporting.
        </p>
        <div className={styles.grid}>
          <Card padded>
            <h2 className={styles.heading}>Facility management</h2>
            <p className={styles.body}>
              Register facilities, manage multiple slots, set availability and
              pricing per facility.
            </p>
          </Card>
          <Card padded>
            <h2 className={styles.heading}>Staff accounts</h2>
            <p className={styles.body}>
              Invite staff with restricted permissions for entry and exit
              verification and active vehicle management.
            </p>
          </Card>
          <Card padded>
            <h2 className={styles.heading}>Revenue reporting</h2>
            <p className={styles.body}>
              Facility-level booking overview, revenue reports, and payout records.
            </p>
          </Card>
          <Card padded>
            <h2 className={styles.heading}>Verification</h2>
            <p className={styles.body}>
              Facility verification is part of onboarding so customers can trust
              commercial listings.
            </p>
          </Card>
        </div>
        <Card padded>
          <h2 className={styles.heading}>Operator onboarding is coming soon</h2>
          <p className={styles.body}>
            The commercial operator dashboard is part of a later development phase.
            Create an account to be ready.
          </p>
          <Link href="/register">
            <Button>Create an account</Button>
          </Link>
        </Card>
      </div>
    </Container>
  )
}