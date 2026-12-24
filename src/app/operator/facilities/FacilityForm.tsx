'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createFacility, updateFacility } from '@/lib/operator/actions'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './FacilityForm.module.css'

type Facility = {
  id: string
  name: string
  address_line: string
  locality: string
  city: string
}

interface Props {
  mode: 'create' | 'edit'
  facility?: Facility
}

export default function FacilityForm({ mode, facility }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setPending(true)
    const result = mode === 'create'
      ? await createFacility(formData)
      : await updateFacility(formData)
    setPending(false)
    if (result.error) setError(result.error)
    else if (mode === 'create') router.push('/operator/facilities')
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      {mode === 'edit' && <input type="hidden" name="id" value={facility?.id} />}
      <Input label="Name" name="name" defaultValue={facility?.name ?? ''} placeholder="Mall A — Ground Floor" required />
      <Input label="Address" name="address_line" defaultValue={facility?.address_line ?? ''} required />
      <div className={styles.row}>
        <Input label="Locality" name="locality" defaultValue={facility?.locality ?? ''} required />
        <Input label="City" name="city" defaultValue={facility?.city ?? 'Patna'} required />
      </div>
      {mode === 'create' && (
        <div className={styles.row}>
          <Input label="Latitude (optional)" name="latitude" type="number" step="any" />
          <Input label="Longitude (optional)" name="longitude" type="number" step="any" />
        </div>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving...' : mode === 'create' ? 'Create facility' : 'Save changes'}
      </Button>
      {error && <p className={styles.error}>{error}</p>}
    </form>
  )
}