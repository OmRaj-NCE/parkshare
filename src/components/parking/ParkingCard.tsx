import Link from 'next/link'
import Image from 'next/image'
import { getPublicPhotoUrl } from '@/lib/storage/url'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import styles from './ParkingCard.module.css'

type Photo = {
  storage_path: string
  is_cover: boolean
  display_order: number
}

type ParkingSpace = {
  id: string
  title: string
  description: string | null
  space_type: string
  locality: string
  city: string
  vehicle_types: string[]
  price_per_hour: number
  price_per_day: number
  price_per_week: number
  booking_mode: string
  parking_photos?: Photo[]
}

const VEHICLE_LABELS: Record<string, string> = {
  two_wheeler: 'Two-wheeler',
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  commercial: 'Commercial',
}

function pickCover(photos?: Photo[]): string | null {
  if (!photos || photos.length === 0) return null
  const cover = photos.find((p) => p.is_cover)
  if (cover) return cover.storage_path
  const sorted = [...photos].sort((a, b) => a.display_order - b.display_order)
  return sorted[0]?.storage_path ?? null
}

export default function ParkingCard({ space }: { space: ParkingSpace }) {
  const cover = pickCover(space.parking_photos)

  return (
    <Link href={`/parking/${space.id}`} className={styles.link}>
      <Card padded={false} className={styles.card}>
        <div className={styles.imageWrap}>
          {cover ? (
            <Image
              src={getPublicPhotoUrl(cover)}
              alt={space.title}
              width={400}
              height={220}
              className={styles.image}
            />
          ) : (
            <div className={styles.noImage}>No photo</div>
          )}
        </div>
        <div className={styles.body}>
          <div className={styles.titleRow}>
            <h3 className={styles.title}>{space.title}</h3>
            <Badge variant={space.booking_mode === 'instant' ? 'success' : 'neutral'}>
              {space.booking_mode === 'instant' ? 'Instant' : 'Approval'}
            </Badge>
          </div>
          <p className={styles.locality}>{space.locality}, {space.city}</p>
          <p className={styles.vehicles}>
            {space.vehicle_types.map((v) => VEHICLE_LABELS[v] ?? v).join(' · ')}
          </p>
          <div className={styles.pricing}>
            <span className={styles.price}>₹{space.price_per_hour}</span>
            <span className={styles.per}>/hr</span>
            <span className={styles.priceAlt}>₹{space.price_per_day}/day</span>
          </div>
        </div>
      </Card>
    </Link>
  )
}