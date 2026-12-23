import { requireRole } from '@/lib/auth/session'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import ParkingSpaceForm from '../ParkingSpaceForm'
import styles from './NewListing.module.css'

export default async function NewListingPage() {
  await requireRole('host')

  return (
    <div>
      <h1 className={styles.title}>Create a listing</h1>
      <p className={styles.lead}>
        Listings start as <strong>draft</strong>. Activate them from My Listings when you are ready to receive bookings.
      </p>
      <Card padded>
        <ParkingSpaceForm mode="create" />
      </Card>
      <p className={styles.back}>
        <Link href="/host/listings">Back to my listings</Link>
      </p>
    </div>
  )
}