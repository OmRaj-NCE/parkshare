'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const VALID_VEHICLE_TYPES = ['two_wheeler', 'car', 'suv', 'van', 'commercial'] as const
const VALID_SPACE_TYPES = ['residential', 'commercial'] as const
const VALID_BOOKING_MODES = ['instant', 'manual'] as const

function parseVehicleTypes(formData: FormData): string[] {
  const values = formData.getAll('vehicle_types') as string[]
  return values.filter((v) => VALID_VEHICLE_TYPES.includes(v as typeof VALID_VEHICLE_TYPES[number]))
}

export async function createParkingSpace(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const title = (formData.get('title') as string || '').trim()
  const description = (formData.get('description') as string || '').trim() || null
  const space_type = formData.get('space_type') as string
  const address_line = (formData.get('address_line') as string || '').trim()
  const locality = (formData.get('locality') as string || '').trim()
  const city = (formData.get('city') as string || 'Patna').trim()
  const latitude = formData.get('latitude') ? Number(formData.get('latitude')) : null
  const longitude = formData.get('longitude') ? Number(formData.get('longitude')) : null
  const vehicle_types = parseVehicleTypes(formData)
  const price_per_hour = Number(formData.get('price_per_hour'))
  const price_per_day = Number(formData.get('price_per_day'))
  const price_per_week = Number(formData.get('price_per_week'))
  const booking_mode = formData.get('booking_mode') as string

  if (!title) return { error: 'Title is required' }
  if (!address_line) return { error: 'Address is required' }
  if (!locality) return { error: 'Locality is required' }
  if (!VALID_SPACE_TYPES.includes(space_type as typeof VALID_SPACE_TYPES[number])) {
    return { error: 'Invalid space type' }
  }
  if (!VALID_BOOKING_MODES.includes(booking_mode as typeof VALID_BOOKING_MODES[number])) {
    return { error: 'Invalid booking mode' }
  }
  if (vehicle_types.length === 0) {
    return { error: 'Select at least one vehicle type' }
  }
  if (isNaN(price_per_hour) || isNaN(price_per_day) || isNaN(price_per_week)) {
    return { error: 'Pricing must be valid numbers' }
  }
  if (price_per_hour < 0 || price_per_day < 0 || price_per_week < 0) {
    return { error: 'Pricing cannot be negative' }
  }
  if (latitude !== null && (latitude < -90 || latitude > 90)) {
    return { error: 'Latitude must be between -90 and 90' }
  }
  if (longitude !== null && (longitude < -180 || longitude > 180)) {
    return { error: 'Longitude must be between -180 and 180' }
  }

  const { data, error } = await supabase
    .from('parking_spaces')
    .insert({
      host_id: user.id,
      title,
      description,
      space_type,
      address_line,
      locality,
      city,
      latitude,
      longitude,
      vehicle_types,
      price_per_hour,
      price_per_day,
      price_per_week,
      booking_mode,
      status: 'draft',
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  revalidatePath('/host/listings')
  return { success: 'Listing created', id: data.id }
}

export async function updateParkingSpace(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const id = formData.get('id') as string
  const title = (formData.get('title') as string || '').trim()
  const description = (formData.get('description') as string || '').trim() || null
  const space_type = formData.get('space_type') as string
  const address_line = (formData.get('address_line') as string || '').trim()
  const locality = (formData.get('locality') as string || '').trim()
  const city = (formData.get('city') as string || 'Patna').trim()
  const latitude = formData.get('latitude') ? Number(formData.get('latitude')) : null
  const longitude = formData.get('longitude') ? Number(formData.get('longitude')) : null
  const vehicle_types = parseVehicleTypes(formData)
  const price_per_hour = Number(formData.get('price_per_hour'))
  const price_per_day = Number(formData.get('price_per_day'))
  const price_per_week = Number(formData.get('price_per_week'))
  const booking_mode = formData.get('booking_mode') as string

  if (!id) return { error: 'Listing id is required' }
  if (!title) return { error: 'Title is required' }
  if (!address_line) return { error: 'Address is required' }
  if (!locality) return { error: 'Locality is required' }
  if (!VALID_SPACE_TYPES.includes(space_type as typeof VALID_SPACE_TYPES[number])) {
    return { error: 'Invalid space type' }
  }
  if (!VALID_BOOKING_MODES.includes(booking_mode as typeof VALID_BOOKING_MODES[number])) {
    return { error: 'Invalid booking mode' }
  }
  if (vehicle_types.length === 0) {
    return { error: 'Select at least one vehicle type' }
  }
  if (isNaN(price_per_hour) || isNaN(price_per_day) || isNaN(price_per_week)) {
    return { error: 'Pricing must be valid numbers' }
  }
  if (price_per_hour < 0 || price_per_day < 0 || price_per_week < 0) {
    return { error: 'Pricing cannot be negative' }
  }

  const { error } = await supabase
    .from('parking_spaces')
    .update({
      title,
      description,
      space_type,
      address_line,
      locality,
      city,
      latitude,
      longitude,
      vehicle_types,
      price_per_hour,
      price_per_day,
      price_per_week,
      booking_mode,
    })
    .eq('id', id)
    .eq('host_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/host/listings')
  return { success: 'Listing updated' }
}

export async function setListingStatus(id: string, status: 'active' | 'paused' | 'draft') {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('parking_spaces')
    .update({ status })
    .eq('id', id)
    .eq('host_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/host/listings')
  revalidatePath('/find-parking')
  return { success: `Listing ${status === 'active' ? 'activated' : status === 'paused' ? 'paused' : 'set to draft'}` }
}

export async function deleteParkingSpace(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('parking_spaces')
    .delete()
    .eq('id', id)
    .eq('host_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/host/listings')
  return { success: 'Listing deleted' }
}