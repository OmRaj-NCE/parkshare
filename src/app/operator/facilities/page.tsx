import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import styles from './Facilities.module.css'

const VERIFICATION_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger'> = {
  pending: 'warning',
  verified: 'success',
  rejected: 'danger',
}

export default async function OperatorFacilitiesPage() {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context) redirect('/operator')

  const supabase = await createClient()
  const { data: facilities } = await supabase
    .from('facilities')
    .select('id, name, locality, city, verification_status, created_at')
    .eq('operator_id', context.operator.id)
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Facilities</h1>
        {context.isOwner && (
          <Link href="/operator/facilities/new">
            <Button>New facility</Button>
          </Link>
        )}
      </div>
      {(!facilities || facilities.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No facilities yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {facilities.map((f) => (
            <Card padded key={f.id}>
              <Link href={`/operator/facilities/${f.id}`} className={styles.link}>
                <div className={styles.row}>
                  <div>
                    <p className={styles.name}>{f.name}</p>
                    <p className={styles.meta}>{f.locality}, {f.city}</p>
                  </div>
                  <Badge variant={VERIFICATION_VARIANT[f.verification_status] ?? 'neutral'}>
                    {f.verification_status}
                  </Badge>
                </div>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}