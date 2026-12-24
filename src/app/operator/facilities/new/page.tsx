import { requireRole } from '@/lib/auth/session'
import { getOperatorContext } from '@/lib/operator/context'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import FacilityForm from '../FacilityForm'
import styles from './NewFacility.module.css'

export default async function NewFacilityPage() {
  await requireRole('operator')
  const context = await getOperatorContext()
  if (!context || !context.isOwner) redirect('/operator/facilities')

  return (
    <div>
      <h1 className={styles.title}>New facility</h1>
      <Card padded>
        <FacilityForm mode="create" />
      </Card>
      <p className={styles.back}>
        <Link href="/operator/facilities">Back to facilities</Link>
      </p>
    </div>
  )
}