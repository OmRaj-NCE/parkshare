'use client'

import { useState } from 'react'
import { deleteVehicle } from '@/lib/vehicles/actions'
import Button from '@/components/ui/Button'

export default function DeleteVehicleButton({ id }: { id: string }) {
  const [pending, setPending] = useState(false)

  async function handleClick() {
    if (!confirm('Delete this vehicle? This cannot be undone.')) return
    setPending(true)
    await deleteVehicle(id)
    setPending(false)
  }

  return (
    <Button type="button" variant="danger" size="sm" onClick={handleClick} disabled={pending}>
      {pending ? 'Deleting...' : 'Delete'}
    </Button>
  )
}