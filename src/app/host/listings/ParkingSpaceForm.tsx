'use client'

import { useState } from 'react'
import { createParkingSpace, updateParkingSpace } from '@/lib/parking/actions'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './ParkingSpaceForm.module.css'

type Listing = {
  id: string
  title: string
  description: string | null
  space_type: string
  address_line: string
  locality: string
  city: string
  latitude: number | null
  longitude: number | null
  vehicle_types: string[]
  price_per_hour: number
  price_per_day: number
  price_per_week: number
  booking_mode: string
}

interface Props {
  mode: 'create' | 'edit'
  listing?: Listing
}

const VEHICLE_TYPES = [
  { value: 'two_wheeler', label: 'Two-wheeler' },
  { value: 'car', label: 'Car' },
  { value: 'suv', label: 'SUV' },
  { value: 'van', label: 'Van' },
  { value: 'commercial', label: 'Commercial' },
]

export default function ParkingSpaceForm({ mode, listing }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    const result = mode === 'create'
      ? await createParkingSpace(formData)
      : await updateParkingSpace(formData)
    if (result.error) setError(result.error)
    else setMessage(result.success ?? null)
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      {mode === 'edit' && <input type="hidden" name="id" value={listing?.id} />}

      <h2 className={styles.sectionTitle}>Basic details</h2>
      <Input label="Title" name="title" defaultValue={listing?.title ?? ''} placeholder="Covered car parking near Bailey Road" required />
      <label className={styles.field}>
        <span className={styles.label}>Description</span>
        <textarea
          name="description"
          defaultValue={listing?.description ?? ''}
          rows={3}
          className={styles.textarea}
          placeholder="Describe the space, access conditions, and any restrictions"
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Space type</span>
        <select name="space_type" defaultValue={listing?.space_type ?? 'residential'} className={styles.select} required>
          <option value="residential">Residential</option>
          <option value="commercial">Commercial</option>
        </select>
      </label>

      <h2 className={styles.sectionTitle}>Location</h2>
      <Input label="Full address" name="address_line" defaultValue={listing?.address_line ?? ''} placeholder="House / building, street" required />
      <div className={styles.row}>
        <Input label="Locality" name="locality" defaultValue={listing?.locality ?? ''} placeholder="Boring Road" required />
        <Input label="City" name="city" defaultValue={listing?.city ?? 'Patna'} required />
      </div>
      <div className={styles.row}>
        <Input label="Latitude (approximate)" name="latitude" type="number" step="any" defaultValue={listing?.latitude?.toString() ?? ''} placeholder="25.5941" />
        <Input label="Longitude (approximate)" name="longitude" type="number" step="any" defaultValue={listing?.longitude?.toString() ?? ''} placeholder="85.1376" />
      </div>
      <p className={styles.hint}>
        Approximate coordinates are shown publicly. The exact address is revealed only after a confirmed booking.
      </p>

      <h2 className={styles.sectionTitle}>Vehicle compatibility</h2>
      <div className={styles.checkboxGroup}>
        {VEHICLE_TYPES.map((vt) => (
          <label key={vt.value} className={styles.checkbox}>
            <input
              type="checkbox"
              name="vehicle_types"
              value={vt.value}
              defaultChecked={listing?.vehicle_types.includes(vt.value) ?? vt.value === 'car'}
            />
            <span>{vt.label}</span>
          </label>
        ))}
      </div>

      <h2 className={styles.sectionTitle}>Pricing (INR)</h2>
      <div className={styles.row}>
        <Input label="Per hour" name="price_per_hour" type="number" step="0.01" min="0" defaultValue={listing?.price_per_hour?.toString() ?? '20'} required />
        <Input label="Per day" name="price_per_day" type="number" step="0.01" min="0" defaultValue={listing?.price_per_day?.toString() ?? '200'} required />
        <Input label="Per week" name="price_per_week" type="number" step="0.01" min="0" defaultValue={listing?.price_per_week?.toString() ?? '1000'} required />
      </div>

      <h2 className={styles.sectionTitle}>Booking mode</h2>
      <label className={styles.field}>
        <span className={styles.label}>How should booking requests be handled?</span>
        <select name="booking_mode" defaultValue={listing?.booking_mode ?? 'manual'} className={styles.select} required>
          <option value="manual">Manual approval — you approve or reject each request</option>
          <option value="instant">Instant booking — confirmed immediately after payment</option>
        </select>
      </label>

      <div className={styles.actions}>
        <Button type="submit">{mode === 'create' ? 'Create listing' : 'Save changes'}</Button>
        {error && <span className={styles.error}>{error}</span>}
        {message && <span className={styles.success}>{message}</span>}
      </div>
    </form>
  )
}