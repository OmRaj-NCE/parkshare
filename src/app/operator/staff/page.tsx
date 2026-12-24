import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import StaffManager from './StaffManager'
import styles from './Staff.module.css'

export default async function OperatorStaffPage() {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context) redirect('/operator')

  const supabase = await createClient()
  const { data: staff } = await supabase
    .from('operator_staff')
    .select('id, user_id, permission_level, created_at, profiles(full_name, phone)')
    .eq('operator_id', context.operator.id)
    .order('created_at', { ascending: false })

  const staffList = (staff ?? []).map((s: any) => ({
    id: s.id as string,
    user_id: s.user_id as string,
    permission_level: s.permission_level as string,
    profiles: Array.isArray(s.profiles) ? (s.profiles[0] ?? null) : s.profiles,
  }))

  return (
    <div>
      <h1 className={styles.title}>Staff</h1>
      <p className={styles.lead}>
        Staff can verify entry and exit codes for bookings on your spaces. Add staff by their user ID.
      </p>
      <Card padded>
        <StaffManager staff={staffList} isOwner={context.isOwner} />
      </Card>
    </div>
  )
}