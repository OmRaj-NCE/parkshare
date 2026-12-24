'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { vehicleSchema } from '@/lib/validation/schemas'
import { ZodError } from 'zod'

const VALID_TYPES = ['two_wheeler', 'car', 'suv', 'van', 'commercial'] as const

export async function createVehicle(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  try {
    const parsed = vehicleSchema.parse({
      vehicle_type: formData.get('vehicle_type') as string,
      registration_number: formData.get('registration_number') as string || '',
      make: formData.get('make') as string || '',
      model: formData.get('model') as string || '',
      color: formData.get('color') as string || '',
    })

    const { error } = await supabase.from('vehicles').insert({
      user_id: user.id,
      vehicle_type: parsed.vehicle_type,
      registration_number: parsed.registration_number,
      make: parsed.make || null,
      model: parsed.model || null,
      color: parsed.color || null,
    })

    if (error) return { error: error.message }
    revalidatePath('/customer/vehicles')
    return { success: 'Vehicle added' }
  } catch (e) {
    if (e instanceof ZodError) {
      return { error: e.issues[0]?.message ?? 'Invalid vehicle data' }
    }
    return { error: 'Could not add vehicle' }
  }
}

export async function updateVehicle(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const id = formData.get('id') as string
  const vehicle_type = formData.get('vehicle_type') as string
  const registration_number = (formData.get('registration_number') as string || '').trim().toUpperCase()
  const make = (formData.get('make') as string || '').trim() || null
  const model = (formData.get('model') as string || '').trim() || null
  const color = (formData.get('color') as string || '').trim() || null

  if (!id) return { error: 'Vehicle id is required' }
  if (!VALID_TYPES.includes(vehicle_type as typeof VALID_TYPES[number])) {
    return { error: 'Invalid vehicle type' }
  }
  if (!registration_number) {
    return { error: 'Registration number is required' }
  }

  const { error } = await supabase
    .from('vehicles')
    .update({ vehicle_type, registration_number, make, model, color })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/customer/vehicles')
  return { success: 'Vehicle updated' }
}

export async function deleteVehicle(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('vehicles')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/customer/vehicles')
  return { success: 'Vehicle deleted' }
}