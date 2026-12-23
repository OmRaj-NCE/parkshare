'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBooking } from '@/lib/booking/actions'
import Button from '@/components/ui/Button'
import styles from './BookingForm.module.css'

type Vehicle = {
  id: string
  vehicle_type: string
  registration_number: string
}

interface Props {
  parkingSpaceId: string
  vehicleTypes: string[]
  bookingMode: string
  vehicles: Vehicle[]
  isLoggedIn: boolean
}

export default function BookingForm({
  parkingSpaceId,
  vehicleTypes,
  bookingMode,
  vehicles,
  isLoggedIn,
}: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const compatibleVehicles = vehicles.filter((v) => vehicleTypes.includes(v.vehicle_type))

  if (!isLoggedIn) {
    return (
      <div className={styles.loginPrompt}>
        <p>Log in to book this parking space.</p>
        <Button onClick={() => router.push('/login')}>Log in</Button>
      </div>
    )
  }

  if (compatibleVehicles.length === 0) {
    return (
      <div className={styles.loginPrompt}>
        <p>You do not have a compatible vehicle. Add one in your dashboard first.</p>
        <Button variant="secondary" onClick={() => router.push('/customer/vehicles')}>
          Manage vehicles
        </Button>
      </div>
    )
  }

  async function handleSubmit(formData: FormData) {
    setError(null)
    setPending(true)

    const startLocal = formData.get('start_at') as string
    const endLocal = formData.get('end_at') as string
    const vehicleId = formData.get('vehicle_id') as string

    if (!startLocal || !endLocal) {
      setError('Please select start and end times')
      setPending(false)
      return
    }

    const result = await createBooking({
      parking_space_id: parkingSpaceId,
      vehicle_id: vehicleId,
      start_at: new Date(startLocal).toISOString(),
      end_at: new Date(endLocal).toISOString(),
    })

    setPending(false)
    if (result.error) {
      setError(result.error)
    } else if (result.bookingId) {
      router.push(`/customer/bookings/${result.bookingId}`)
    }
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>Start</span>
        <input type="datetime-local" name="start_at" className={styles.input} required />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>End</span>
        <input type="datetime-local" name="end_at" className={styles.input} required />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Vehicle</span>
        <select name="vehicle_id" className={styles.select} required>
          {compatibleVehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.registration_number} ({v.vehicle_type})
            </option>
          ))}
        </select>
      </label>
      {error && <p className={styles.error}>{error}</p>}
      <Button type="submit" fullWidth disabled={pending}>
        {pending ? 'Creating booking...' : bookingMode === 'instant' ? 'Book now' : 'Request booking'}
      </Button>
      <p className={styles.note}>
        {bookingMode === 'instant'
          ? 'You will confirm payment in the next step (test mode).'
          : 'The host will approve or reject your request.'}
      </p>
    </form>
  )
}