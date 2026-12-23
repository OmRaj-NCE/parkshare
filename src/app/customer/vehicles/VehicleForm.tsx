'use client'

import { useState } from 'react'
import { createVehicle, updateVehicle } from '@/lib/vehicles/actions'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './VehicleForm.module.css'

type Vehicle = {
  id: string
  vehicle_type: string
  registration_number: string
  make: string | null
  model: string | null
  color: string | null
}

interface Props {
  mode: 'create' | 'edit'
  vehicle?: Vehicle
}

export default function VehicleForm({ mode, vehicle }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const result = mode === 'create'
      ? await createVehicle(formData)
      : await updateVehicle(formData)
    if (result.error) setError(result.error)
    else setMessage(result.success ?? null)
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      {mode === 'edit' && <input type="hidden" name="id" value={vehicle?.id} />}
      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>Vehicle type</span>
          <select
            name="vehicle_type"
            defaultValue={vehicle?.vehicle_type ?? 'car'}
            className={styles.select}
            required
          >
            <option value="two_wheeler">Two-wheeler</option>
            <option value="car">Car</option>
            <option value="suv">SUV</option>
            <option value="van">Van</option>
            <option value="commercial">Commercial</option>
          </select>
        </label>
        <Input
          label="Registration number"
          name="registration_number"
          defaultValue={vehicle?.registration_number ?? ''}
          placeholder="BR01AB1234"
          required
        />
      </div>
      <div className={styles.row}>
        <Input label="Make" name="make" defaultValue={vehicle?.make ?? ''} placeholder="Maruti" />
        <Input label="Model" name="model" defaultValue={vehicle?.model ?? ''} placeholder="Swift" />
        <Input label="Color" name="color" defaultValue={vehicle?.color ?? ''} placeholder="White" />
      </div>
      <div className={styles.actions}>
        <Button type="submit" variant={mode === 'create' ? 'primary' : 'secondary'}>
          {mode === 'create' ? 'Add vehicle' : 'Save changes'}
        </Button>
        {error && <span className={styles.error}>{error}</span>}
        {message && <span className={styles.success}>{message}</span>}
      </div>
    </form>
  )
}