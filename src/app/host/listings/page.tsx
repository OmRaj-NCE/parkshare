import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { getPublicPhotoUrl } from '@/lib/storage/url'
import Image from 'next/image'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ListingActions from './ListingActions'
import styles from './Listings.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'neutral',
  pending_verification: 'warning',
  active: 'success',
  paused: 'neutral',
  rejected: 'danger',
}

export default async function ListingsPage() {
  const { user } = await requireRole('host')
  const supabase = await createClient()

  const { data: listings } = await supabase
    .from('parking_spaces')
    .select('*')
    .eq('host_id', user.id)
    .order('created_at', { ascending: false })

  const listingIds = (listings ?? []).map((l) => l.id)
  let coverByListing = new Map<string, string>()
  if (listingIds.length > 0) {
    const { data: photos } = await supabase
      .from('parking_photos')
      .select('parking_space_id, storage_path, is_cover, display_order')
      .in('parking_space_id', listingIds)
      .order('display_order', { ascending: true })

    for (const photo of photos ?? []) {
      const existing = coverByListing.get(photo.parking_space_id)
      if (!existing || photo.is_cover) {
        coverByListing.set(photo.parking_space_id, photo.storage_path)
      }
    }
  }

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>My Listings</h1>
        <Link href="/host/listings/new">
          <Button>Create listing</Button>
        </Link>
      </div>

      {(!listings || listings.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No listings yet. Create your first one.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {listings.map((listing) => {
            const coverPath = coverByListing.get(listing.id)
            return (
              <Card padded key={listing.id}>
                <div className={styles.listingRow}>
                  {coverPath && (
                    <div className={styles.thumb}>
                      <Image
                        src={getPublicPhotoUrl(coverPath)}
                        alt={listing.title}
                        width={120}
                        height={80}
                        className={styles.thumbImage}
                      />
                    </div>
                  )}
                  <div className={styles.info}>
                    <div className={styles.titleRow}>
                      <p className={styles.listingTitle}>{listing.title}</p>
                      <Badge variant={STATUS_VARIANT[listing.status] ?? 'neutral'}>
                        {listing.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className={styles.meta}>
                      {listing.locality}, {listing.city} · {listing.space_type}
                    </p>
                    <p className={styles.pricing}>
                      ₹{listing.price_per_hour}/hr · ₹{listing.price_per_day}/day · ₹{listing.price_per_week}/week
                    </p>
                  </div>
                  <ListingActions id={listing.id} status={listing.status} />
                </div>
                <p className={styles.address}>
                  Address (private): {listing.address_line}
                </p>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}