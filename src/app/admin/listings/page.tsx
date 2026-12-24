import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import ListingStatusButtons from './ListingStatusButtons'
import styles from './Listings.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  draft: 'neutral',
  pending_verification: 'warning',
  active: 'success',
  paused: 'neutral',
  rejected: 'danger',
}

export default async function AdminListingsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: listings } = await supabase
    .from('parking_spaces')
    .select(`
      id, title, status, locality, city, price_per_hour,
      booking_mode, created_at,
      host_id
    `)
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 className={styles.title}>Listings</h1>
      <p className={styles.lead}>
        All parking spaces. Admin can pause, reject, or reactivate listings.
      </p>

      {(!listings || listings.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No listings yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {listings.map((listing) => (
            <Card padded key={listing.id}>
              <div className={styles.row}>
                <div className={styles.info}>
                  <div className={styles.titleRow}>
                    <Link href={`/parking/${listing.id}`} className={styles.listingTitle}>
                      {listing.title}
                    </Link>
                    <Badge variant={STATUS_VARIANT[listing.status] ?? 'neutral'}>
                      {listing.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className={styles.meta}>
                    {listing.locality}, {listing.city} · ₹{listing.price_per_hour}/hr · {listing.booking_mode}
                  </p>
                  <p className={styles.meta}>
                    Host: {listing.host_id}
                  </p>
                </div>
                <ListingStatusButtons id={listing.id} currentStatus={listing.status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}