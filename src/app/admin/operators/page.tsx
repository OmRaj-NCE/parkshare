import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import VerifyOperatorButtons from './VerifyOperatorButtons'
import VerifyFacilityButtons from './VerifyFacilityButtons'
import styles from './Operators.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger'> = {
  pending: 'warning',
  verified: 'success',
  rejected: 'danger',
}

export default async function AdminOperatorsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: operators } = await supabase
    .from('operators')
    .select('id, business_name, contact_email, contact_phone, verification_status, created_at')
    .order('created_at', { ascending: false })

  const operatorIds = (operators ?? []).map((o) => o.id)

  let facilities: any[] = []
  if (operatorIds.length > 0) {
    const { data } = await supabase
      .from('facilities')
      .select('id, operator_id, name, locality, city, verification_status')
      .in('operator_id', operatorIds)
      .order('created_at', { ascending: false })
    facilities = data ?? []
  }

  const facilitiesByOperator = facilities.reduce<Record<string, any[]>>((acc, f) => {
    if (!acc[f.operator_id]) acc[f.operator_id] = []
    acc[f.operator_id].push(f)
    return acc
  }, {})

  return (
    <div>
      <h1 className={styles.title}>Operators</h1>
      <p className={styles.lead}>
        Verify operator accounts and their facilities. Verified operators can be trusted by customers.
      </p>

      {(!operators || operators.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No operators yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {operators.map((op) => (
            <Card padded key={op.id}>
              <div className={styles.row}>
                <div className={styles.info}>
                  <div className={styles.titleRow}>
                    <p className={styles.name}>{op.business_name}</p>
                    <Badge variant={STATUS_VARIANT[op.verification_status] ?? 'neutral'}>
                      {op.verification_status}
                    </Badge>
                  </div>
                  <p className={styles.meta}>
                    {op.contact_email ?? 'No email'} · {op.contact_phone ?? 'No phone'}
                  </p>
                  <p className={styles.meta}>ID: {op.id}</p>
                </div>
                <VerifyOperatorButtons operatorId={op.id} currentStatus={op.verification_status} />
              </div>

              {(facilitiesByOperator[op.id] ?? []).length > 0 && (
                <div className={styles.facilities}>
                  <p className={styles.facilitiesHeading}>Facilities</p>
                  {(facilitiesByOperator[op.id] ?? []).map((f) => (
                    <div key={f.id} className={styles.facilityRow}>
                      <div>
                        <p className={styles.facilityName}>{f.name}</p>
                        <p className={styles.meta}>{f.locality}, {f.city}</p>
                      </div>
                      <div className={styles.facilityRight}>
                        <Badge variant={STATUS_VARIANT[f.verification_status] ?? 'neutral'}>
                          {f.verification_status}
                        </Badge>
                        <VerifyFacilityButtons facilityId={f.id} currentStatus={f.verification_status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}