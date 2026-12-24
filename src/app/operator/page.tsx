import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import OnboardingForm from './onboarding/OnboardingForm'
import styles from './OperatorHome.module.css'

const VERIFICATION_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger'> = {
  pending: 'warning',
  verified: 'success',
  rejected: 'danger',
}

export default async function OperatorDashboardPage() {
  await requireRole('operator')
  const context = await getOperatorContext()

  // No operator yet — show onboarding
  if (!context) {
    return (
      <div>
        <h1 className={styles.title}>Become a ParkShare operator</h1>
        <p className={styles.lead}>
          Register your business to manage facilities, staff, and revenue on ParkShare.
        </p>
        <Card padded>
          <OnboardingForm />
        </Card>
      </div>
    )
  }

  const { operator, isOwner } = context
  const supabase = await createClient()

  const { count: facilityCount } = await supabase
    .from('facilities')
    .select('id', { count: 'exact', head: true })
    .eq('operator_id', operator.id)

  const { data: spaces } = await supabase
    .from('parking_spaces')
    .select('id')
    .eq('host_id', operator.owner_id)
  const spaceIds = (spaces ?? []).map((s) => s.id)

  let bookingCount = 0
  if (spaceIds.length > 0) {
    const { count } = await supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .in('parking_space_id', spaceIds)
    bookingCount = count ?? 0
  }

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>{operator.business_name}</h1>
        <Badge variant={VERIFICATION_VARIANT[operator.verification_status] ?? 'neutral'}>
          {operator.verification_status}
        </Badge>
        {!isOwner && <Badge variant="info">{context.permissionLevel}</Badge>}
      </div>
      <p className={styles.lead}>
        {isOwner ? 'Operator dashboard' : `Staff view (${context.permissionLevel})`}
      </p>

      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Facilities</p>
          <p className={styles.statValue}>{facilityCount ?? 0}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Parking spaces</p>
          <p className={styles.statValue}>{spaceIds.length}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Bookings</p>
          <p className={styles.statValue}>{bookingCount}</p>
        </Card>
      </div>

      {operator.verification_status === 'pending' && (
        <Card padded>
          <p className={styles.note}>
            Your operator account is pending verification. Admin verification comes in Part 25.
            You can create facilities and staff now; verification status will be reviewed by admin.
          </p>
        </Card>
      )}

      {isOwner && (
        <Card padded>
          <h2 className={styles.sectionTitle}>Get started</h2>
          <p className={styles.sectionText}>
            Create your first facility to organize your parking spaces.
          </p>
          <Link href="/operator/facilities">
            <Button>Manage facilities</Button>
          </Link>
        </Card>
      )}
    </div>
  )
}