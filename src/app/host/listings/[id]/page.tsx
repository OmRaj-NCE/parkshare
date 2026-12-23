import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import ParkingSpaceForm from '../ParkingSpaceForm'
import PhotoManager from './PhotoManager'
import AvailabilityManager from './AvailabilityManager'
import styles from './EditListing.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'neutral',
  pending_verification: 'warning',
  active: 'success',
  paused: 'neutral',
  rejected: 'danger',
}

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole('host')
  const { id } = await params
  const supabase = await createClient()

  const { data: listing } = await supabase
    .from('parking_spaces')
    .select('*')
    .eq('id', id)
    .single()

  if (!listing) {
    notFound()
  }

  const { data: photos } = await supabase
    .from('parking_photos')
    .select('*')
    .eq('parking_space_id', id)
    .order('display_order', { ascending: true })

  const { data: rules } = await supabase
    .from('availability_rules')
    .select('*')
    .eq('parking_space_id', id)
    .order('day_of_week', { ascending: true })

  const { data: blocks } = await supabase
    .from('availability_blocks')
    .select('*')
    .eq('parking_space_id', id)
    .order('start_at', { ascending: true })

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Edit listing</h1>
        <Badge variant={STATUS_VARIANT[listing.status] ?? 'neutral'}>
          {listing.status.replace('_', ' ')}
        </Badge>
      </div>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Photos</h2>
        <PhotoManager parkingSpaceId={listing.id} photos={photos ?? []} />
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Availability</h2>
        <AvailabilityManager
          parkingSpaceId={listing.id}
          rules={rules ?? []}
          blocks={blocks ?? []}
        />
      </Card>

      <Card padded>
        <h2 className={styles.sectionTitle}>Listing details</h2>
        <ParkingSpaceForm mode="edit" listing={listing} />
      </Card>

      <p className={styles.back}>
        <Link href="/host/listings">Back to my listings</Link>
      </p>
    </div>
  )
}