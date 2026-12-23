import { getParkingSpaceById } from '@/lib/parking/queries'
import { createClient } from '@/lib/supabase/server'
import { getSessionUser } from '@/lib/auth/session'
import BookingForm from '@/components/booking/BookingForm'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getPublicPhotoUrl } from '@/lib/storage/url'
import Container from '@/components/ui/Container'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import styles from './ParkingDetail.module.css'

const VEHICLE_LABELS: Record<string, string> = {
  two_wheeler: 'Two-wheeler',
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  commercial: 'Commercial',
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime(t: string) {
  return t.slice(0, 5)
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default async function ParkingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { space } = await getParkingSpaceById(id)

  if (!space || space.status !== 'active') {
    notFound()
  }

  const user = await getSessionUser()
  const supabase = await createClient()

  let vehicles: { id: string; vehicle_type: string; registration_number: string }[] = []
  if (user) {
    const { data } = await supabase
      .from('vehicles')
      .select('id, vehicle_type, registration_number')
      .eq('user_id', user.id)
    vehicles = data ?? []
  }

  const photos = [...(space.parking_photos ?? [])].sort((a, b) => {
    if (a.is_cover && !b.is_cover) return -1
    if (!a.is_cover && b.is_cover) return 1
    return a.display_order - b.display_order
  })

  const rules = [...(space.availability_rules ?? [])].sort(
    (a, b) => a.day_of_week - b.day_of_week
  )

  const now = new Date()
  const activeBlocks = (space.availability_blocks ?? []).filter(
    (b) => new Date(b.end_at) > now
  )

  return (
    <Container>
      <div className={styles.page}>
        <Link href="/find-parking" className={styles.back}>
          ← Back to search
        </Link>

        <div className={styles.layout}>
          <div>
            <div className={styles.gallery}>
              {photos.length > 0 ? (
                photos.map((photo, i) => (
                  <div key={photo.storage_path} className={i === 0 ? styles.mainPhoto : styles.thumb}>
                    <Image
                      src={getPublicPhotoUrl(photo.storage_path)}
                      alt={`${space.title} photo ${i + 1}`}
                      width={i === 0 ? 800 : 200}
                      height={i === 0 ? 450 : 120}
                      className={styles.photo}
                    />
                  </div>
                ))
              ) : (
                <div className={styles.noPhoto}>No photos available</div>
              )}
            </div>

            <Card padded className={styles.section}>
              <h1 className={styles.title}>{space.title}</h1>
              <div className={styles.metaRow}>
                <Badge variant={space.space_type === 'commercial' ? 'info' : 'neutral'}>
                  {space.space_type}
                </Badge>
                <Badge variant={space.booking_mode === 'instant' ? 'success' : 'neutral'}>
                  {space.booking_mode === 'instant' ? 'Instant booking' : 'Manual approval'}
                </Badge>
              </div>
              {space.description && <p className={styles.description}>{space.description}</p>}
            </Card>

            <Card padded className={styles.section}>
              <h2 className={styles.sectionTitle}>Location</h2>
              <p className={styles.locality}>{space.locality}, {space.city}</p>
              <p className={styles.privacyNote}>
                The exact address is shared only after your booking is confirmed.
              </p>
            </Card>

            <Card padded className={styles.section}>
              <h2 className={styles.sectionTitle}>Availability</h2>
              {rules.length === 0 ? (
                <p className={styles.privacyNote}>
                  The host has not published a weekly schedule yet.
                </p>
              ) : (
                <ul className={styles.schedule}>
                  {rules.map((rule) => (
                    <li key={rule.id}>
                      <span className={styles.day}>{DAYS[rule.day_of_week]}</span>
                      <span>{formatTime(rule.start_time)}–{formatTime(rule.end_time)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {activeBlocks.length > 0 && (
                <div className={styles.blocked}>
                  <p className={styles.blockedHeading}>Blocked periods</p>
                  <ul className={styles.schedule}>
                    {activeBlocks.map((block) => (
                      <li key={block.id}>
                        <span>
                          {formatDateTime(block.start_at)} → {formatDateTime(block.end_at)}
                          {block.reason ? ` (${block.reason})` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card padded className={styles.section}>
              <h2 className={styles.sectionTitle}>Vehicle compatibility</h2>
              <p>{space.vehicle_types.map((v) => VEHICLE_LABELS[v] ?? v).join(' · ')}</p>
            </Card>
          </div>

          <aside>
            <Card padded className={styles.bookingCard}>
              <div className={styles.pricing}>
                <p className={styles.price}>₹{space.price_per_hour}<span className={styles.per}>/hour</span></p>
                <p className={styles.priceAlt}>₹{space.price_per_day}/day · ₹{space.price_per_week}/week</p>
              </div>
              <BookingForm
                parkingSpaceId={space.id}
                vehicleTypes={space.vehicle_types}
                bookingMode={space.booking_mode}
                vehicles={vehicles}
                isLoggedIn={!!user}
              />
            </Card>
          </aside>
        </div>
      </div>
    </Container>
  )
}