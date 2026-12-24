'use client'

import { useState } from 'react'
import { createFacilitySlot, deleteFacilitySlot } from '@/lib/operator/actions'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import styles from './SlotManager.module.css'

type Slot = {
  id: string
  slot_label: string
  slot_type: string
  status: string
  parking_space_id: string | null
}

type HostSpace = { id: string; title: string; locality: string }

interface Props {
  facilityId: string
  slots: Slot[]
  hostSpaces: HostSpace[]
  isOwner: boolean
}

const TYPE_LABELS: Record<string, string> = {
  two_wheeler: 'Two-wheeler',
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  commercial: 'Commercial',
}

export default function SlotManager({ facilityId, slots, hostSpaces, isOwner }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleAdd(formData: FormData) {
    setError(null)
    formData.set('facility_id', facilityId)
    setPending(true)
    const result = await createFacilitySlot(formData)
    setPending(false)
    if (result.error) setError(result.error)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this slot?')) return
    setError(null)
    const result = await deleteFacilitySlot(id)
    if (result.error) setError(result.error)
  }

  return (
    <div>
      {slots.length === 0 ? (
        <p className={styles.empty}>No slots yet.</p>
      ) : (
        <ul className={styles.list}>
          {slots.map((slot) => (
            <li key={slot.id} className={styles.slotRow}>
              <div>
                <p className={styles.slotLabel}>{slot.slot_label}</p>
                <p className={styles.slotMeta}>
                  {TYPE_LABELS[slot.slot_type] ?? slot.slot_type} · {slot.status}
                  {slot.parking_space_id ? ' · linked' : ''}
                </p>
              </div>
              {isOwner && (
                <Button variant="ghost" size="sm" onClick={() => handleDelete(slot.id)}>
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {isOwner && (
        <form action={handleAdd} className={styles.form}>
          <input type="text" name="slot_label" placeholder="Slot A1" className={styles.input} required />
          <select name="slot_type" className={styles.select} defaultValue="car">
            <option value="two_wheeler">Two-wheeler</option>
            <option value="car">Car</option>
            <option value="suv">SUV</option>
            <option value="van">Van</option>
            <option value="commercial">Commercial</option>
          </select>
          <select name="parking_space_id" className={styles.select}>
            <option value="">No linked space (optional)</option>
            {hostSpaces.map((s) => (
              <option key={s.id} value={s.id}>{s.title} ({s.locality})</option>
            ))}
          </select>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? 'Adding...' : 'Add slot'}
          </Button>
        </form>
      )}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}