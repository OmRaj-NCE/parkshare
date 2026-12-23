'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import ParkingMap from '@/components/parking/ParkingMap'
import ParkingCard from '@/components/parking/ParkingCard'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './FindParkingClient.module.css'

type Space = {
  id: string
  title: string
  description: string | null
  space_type: string
  locality: string
  city: string
  latitude: number | null
  longitude: number | null
  vehicle_types: string[]
  price_per_hour: number
  price_per_day: number
  price_per_week: number
  booking_mode: string
  parking_photos?: { storage_path: string; is_cover: boolean; display_order: number }[]
}

export default function FindParkingClient({ spaces }: { spaces: Space[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [view, setView] = useState<'list' | 'map'>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  function applyFilters(formData: FormData) {
    const params = new URLSearchParams()
    const locality = (formData.get('locality') as string || '').trim()
    const vehicle = formData.get('vehicle') as string
    const type = formData.get('type') as string
    const mode = formData.get('mode') as string
    const min = formData.get('min') as string
    const max = formData.get('max') as string
    if (locality) params.set('locality', locality)
    if (vehicle) params.set('vehicle', vehicle)
    if (type) params.set('type', type)
    if (mode) params.set('mode', mode)
    if (min) params.set('min', min)
    if (max) params.set('max', max)
    router.push(`/find-parking?${params.toString()}`)
  }

  const selectedSpace = selectedId ? spaces.find((s) => s.id === selectedId) : null

  return (
    <div>
      <form action={applyFilters} className={styles.filters}>
        <Input
          label="Locality"
          name="locality"
          defaultValue={searchParams.get('locality') ?? ''}
          placeholder="Boring Road"
        />
        <label className={styles.field}>
          <span className={styles.label}>Vehicle</span>
          <select name="vehicle" defaultValue={searchParams.get('vehicle') ?? ''} className={styles.select}>
            <option value="">Any</option>
            <option value="two_wheeler">Two-wheeler</option>
            <option value="car">Car</option>
            <option value="suv">SUV</option>
            <option value="van">Van</option>
            <option value="commercial">Commercial</option>
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Type</span>
          <select name="type" defaultValue={searchParams.get('type') ?? ''} className={styles.select}>
            <option value="">Any</option>
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Booking</span>
          <select name="mode" defaultValue={searchParams.get('mode') ?? ''} className={styles.select}>
            <option value="">Any</option>
            <option value="instant">Instant</option>
            <option value="manual">Manual approval</option>
          </select>
        </label>
        <Input
          label="Min ₹/hr"
          name="min"
          type="number"
          min="0"
          defaultValue={searchParams.get('min') ?? ''}
        />
        <Input
          label="Max ₹/hr"
          name="max"
          type="number"
          min="0"
          defaultValue={searchParams.get('max') ?? ''}
        />
        <div className={styles.filterActions}>
          <Button type="submit">Apply filters</Button>
          <Button type="button" variant="ghost" onClick={() => router.push('/find-parking')}>
            Clear
          </Button>
        </div>
      </form>

      <div className={styles.viewToggle}>
        <Button
          type="button"
          variant={view === 'list' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setView('list')}
        >
          List view
        </Button>
        <Button
          type="button"
          variant={view === 'map' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setView('map')}
        >
          Map view
        </Button>
      </div>

      {spaces.length === 0 ? (
        <div className={styles.empty}>
          <p>No parking spaces match your filters.</p>
          <p className={styles.emptyHint}>Try clearing filters or searching a different locality.</p>
        </div>
      ) : view === 'list' ? (
        <div className={styles.grid}>
          {spaces.map((space) => (
            <ParkingCard key={space.id} space={space} />
          ))}
        </div>
      ) : (
        <div className={styles.mapLayout}>
          <div className={styles.mapWrap}>
            <ParkingMap spaces={spaces} onSelect={setSelectedId} />
          </div>
          <div className={styles.mapSide}>
            {selectedSpace ? (
              <ParkingCard space={selectedSpace} />
            ) : (
              <p className={styles.mapHint}>Click a marker to see the space.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}