import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Card from '@/components/ui/Card'
import styles from './Revenue.module.css'

export default async function OperatorRevenuePage() {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context) redirect('/operator')

  const supabase = await createClient()
  const ownerId = context.operator.owner_id

  // Operator's spaces
  const { data: spaces } = await supabase
    .from('parking_spaces')
    .select('id')
    .eq('host_id', ownerId)
  const spaceIds = (spaces ?? []).map((s) => s.id)

  let bookings: any[] = []
  if (spaceIds.length > 0) {
    const { data } = await supabase
      .from('bookings')
      .select('id, host_earnings, status')
      .in('parking_space_id', spaceIds)
      .in('status', ['completed', 'confirmed', 'checked_in'])
    bookings = data ?? []
  }

  const completedEarnings = bookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + Number(b.host_earnings), 0)

  const pendingEarnings = bookings
    .filter((b) => ['confirmed', 'checked_in'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.host_earnings), 0)

  return (
    <div>
      <h1 className={styles.title}>Revenue</h1>
      <p className={styles.lead}>
        Revenue from bookings on this operator's spaces. Payouts are manual during the pilot.
      </p>

      <div className={styles.stats}>
        <Card padded>
          <p className={styles.statLabel}>Completed earnings</p>
          <p className={styles.statValue}>₹{completedEarnings.toFixed(2)}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Pending (active bookings)</p>
          <p className={styles.statValue}>₹{pendingEarnings.toFixed(2)}</p>
        </Card>
        <Card padded>
          <p className={styles.statLabel}>Total bookings</p>
          <p className={styles.statValue}>{bookings.length}</p>
        </Card>
      </div>

      <p className={styles.note}>
        Note: Payouts are handled manually during the pilot. Automated payouts require a verified
        payment gateway and business KYC.
      </p>
    </div>
  )
}