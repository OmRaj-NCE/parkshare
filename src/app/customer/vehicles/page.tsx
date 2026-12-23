import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import VehicleForm from './VehicleForm'
import DeleteVehicleButton from './DeleteVehicleButton'
import styles from './Vehicles.module.css'

const TYPE_LABELS: Record<string, string> = {
  two_wheeler: 'Two-wheeler',
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  commercial: 'Commercial',
}

export default async function VehiclesPage() {
  const { user } = await requireRole('customer')
  const supabase = await createClient()

  const { data: vehicles } = await supabase
    .from('vehicles')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>My Vehicles</h1>
        <Badge variant="info">{vehicles?.length ?? 0}</Badge>
      </div>
      <p className={styles.lead}>
        Add the vehicles you will use when booking parking.
      </p>

      <Card padded>
        <h2 className={styles.sectionTitle}>Add a vehicle</h2>
        <VehicleForm mode="create" />
      </Card>

      <div className={styles.list}>
        {(!vehicles || vehicles.length === 0) ? (
          <Card padded>
            <p className={styles.empty}>No vehicles yet. Add one above.</p>
          </Card>
        ) : (
          vehicles.map((vehicle) => (
            <Card padded key={vehicle.id}>
              <div className={styles.vehicleRow}>
                <div className={styles.vehicleInfo}>
                  <p className={styles.reg}>{vehicle.registration_number}</p>
                  <p className={styles.meta}>
                    {TYPE_LABELS[vehicle.vehicle_type] ?? vehicle.vehicle_type}
                    {vehicle.make ? ` · ${vehicle.make}` : ''}
                    {vehicle.model ? ` ${vehicle.model}` : ''}
                    {vehicle.color ? ` · ${vehicle.color}` : ''}
                  </p>
                </div>
                <div className={styles.vehicleActions}>
                  <DeleteVehicleButton id={vehicle.id} />
                </div>
              </div>
              <details className={styles.editDetails}>
                <summary>Edit</summary>
                <VehicleForm mode="edit" vehicle={vehicle} />
              </details>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}