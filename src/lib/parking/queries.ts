import { createClient } from '@/lib/supabase/server'

export type ParkingFilters = {
  locality?: string
  vehicleType?: string
  spaceType?: string
  bookingMode?: string
  minPrice?: number
  maxPrice?: number
}

export async function searchParkingSpaces(filters: ParkingFilters) {
  const supabase = await createClient()

  let query = supabase
    .from('parking_spaces')
    .select(`
      id, title, description, space_type, locality, city,
      latitude, longitude, vehicle_types,
      price_per_hour, price_per_day, price_per_week,
      booking_mode, status, created_at,
      parking_photos(storage_path, is_cover, display_order)
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (filters.locality && filters.locality.trim()) {
    query = query.ilike('locality', `%${filters.locality.trim()}%`)
  }
  if (filters.vehicleType) {
    query = query.contains('vehicle_types', [filters.vehicleType])
  }
  if (filters.spaceType) {
    query = query.eq('space_type', filters.spaceType)
  }
  if (filters.bookingMode) {
    query = query.eq('booking_mode', filters.bookingMode)
  }
  if (filters.minPrice !== undefined && !isNaN(filters.minPrice)) {
    query = query.gte('price_per_hour', filters.minPrice)
  }
  if (filters.maxPrice !== undefined && !isNaN(filters.maxPrice)) {
    query = query.lte('price_per_hour', filters.maxPrice)
  }

  const { data, error } = await query

  if (error) {
    return { spaces: [], error: error.message }
  }

  return { spaces: data ?? [], error: null }
}

export async function getParkingSpaceById(id: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('parking_spaces')
    .select(`
      id, title, description, space_type, locality, city,
      latitude, longitude, vehicle_types,
      price_per_hour, price_per_day, price_per_week,
      booking_mode, status, created_at,
      parking_photos(id, storage_path, is_cover, display_order),
      availability_rules(id, day_of_week, start_time, end_time),
      availability_blocks(id, start_at, end_at, reason)
    `)
    .eq('id', id)
    .single()

  if (error || !data) {
    return { space: null, error: error?.message ?? 'Not found' }
  }

  return { space: data, error: null }
}