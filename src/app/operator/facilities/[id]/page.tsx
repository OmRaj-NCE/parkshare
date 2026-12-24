import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import FacilityForm from '../FacilityForm'
import SlotManager from './SlotManager'
import styles from './FacilityDetail.module.css'

export default async function FacilityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context) redirect('/operator')

  const { id } = await params
  const supabase = await createClient()

  const { data: facility } = await supabase
    .from('facilities')
    .select('*')
    .eq('id', id)
    .single()

  if (!facility || facility.operator_id !== context.operator.id) {
    notFound()
  }

  const { data: slots } = await supabase
    .from('facility_slots')
    .select('*')
    .eq('facility_id', id)
    .order('slot_label', { ascending: true })

  // Owner's parking spaces (for linking)
  let hostSpaces: { id: string; title: string; locality: string }[] = []
  if (context.isOwner) {
    const { data } = await supabase
      .from('parking_spaces')
      .select('id, title, locality')
      .eq('host_id', context.user.id)
    hostSpaces = data ?? []
  }

  return (
    <div>
      <Link href="/operator/facilities" className={styles.back}>← Back to facilities</Link>
      <div className={styles.header}>
        <h1 className={styles.title}>{facility.name}</h1>
        <Badge variant={facility.verification_status === 'verified' ? 'success' : 'warning'}>
          {facility.verification_status}
        </Badge>
      </div>
      <p className={styles.meta}>{facility.locality}, {facility.city}</p>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Slots</h2>
        <SlotManager
          facilityId={facility.id}
          slots={slots ?? []}
          hostSpaces={hostSpaces}
          isOwner={context.isOwner}
        />
      </Card>

      {context.isOwner && (
        <Card padded>
          <h2 className={styles.sectionTitle}>Edit facility</h2>
          <FacilityForm mode="edit" facility={facility} />
        </Card>
      )}
    </div>
  )
}