import { searchParkingSpaces } from '@/lib/parking/queries'
import Container from '@/components/ui/Container'
import FindParkingClient from './FindParkingClient'
import styles from './FindParking.module.css'

export const dynamic = 'force-dynamic'

export default async function FindParkingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const get = (key: string) => (Array.isArray(params[key]) ? params[key][0] : params[key]) ?? ''

  const filters = {
    locality: get('locality'),
    vehicleType: get('vehicle'),
    spaceType: get('type'),
    bookingMode: get('mode'),
    minPrice: get('min') ? Number(get('min')) : undefined,
    maxPrice: get('max') ? Number(get('max')) : undefined,
  }

  const { spaces, error } = await searchParkingSpaces(filters)

  return (
    <Container>
      <div className={styles.page}>
        <div className={styles.header}>
          <h1 className={styles.title}>Find parking</h1>
          <p className={styles.subtitle}>
            {spaces.length} available {spaces.length === 1 ? 'space' : 'spaces'} in Patna
          </p>
        </div>
        {error && <p className={styles.error}>Could not load listings: {error}</p>}
        <FindParkingClient spaces={spaces} />
      </div>
    </Container>
  )
}