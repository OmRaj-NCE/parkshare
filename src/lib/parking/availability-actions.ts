'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addAvailabilityRule(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const parking_space_id = formData.get('parking_space_id') as string
  const day_of_week = Number(formData.get('day_of_week'))
  const start_time = formData.get('start_time') as string
  const end_time = formData.get('end_time') as string

  if (!parking_space_id) return { error: 'Listing id is required' }
  if (isNaN(day_of_week) || day_of_week < 0 || day_of_week > 6) {
    return { error: 'Day of week must be 0 (Sunday) to 6 (Saturday)' }
  }
  if (!start_time || !end_time) return { error: 'Start and end time are required' }
  if (end_time <= start_time) return { error: 'End time must be after start time' }

  const { data: space } = await supabase
    .from('parking_spaces')
    .select('host_id')
    .eq('id', parking_space_id)
    .single()

  if (!space || space.host_id !== user.id) {
    return { error: 'You do not own this listing' }
  }

  const { error } = await supabase.from('availability_rules').insert({
    parking_space_id,
    day_of_week,
    start_time,
    end_time,
  })

  if (error) return { error: error.message }

  revalidatePath(`/host/listings/${parking_space_id}`)
  revalidatePath(`/parking/${parking_space_id}`)
  return { success: 'Availability rule added' }
}

export async function deleteAvailabilityRule(ruleId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: rule } = await supabase
    .from('availability_rules')
    .select('id, parking_space_id, parking_spaces(host_id)')
    .eq('id', ruleId)
    .single()

  if (!rule) return { error: 'Rule not found' }
  const hostId = (rule as any).parking_spaces?.host_id
  if (hostId !== user.id) return { error: 'You do not own this listing' }

  const { error } = await supabase
    .from('availability_rules')
    .delete()
    .eq('id', ruleId)

  if (error) return { error: error.message }

  revalidatePath(`/host/listings/${rule.parking_space_id}`)
  revalidatePath(`/parking/${rule.parking_space_id}`)
  return { success: 'Rule removed' }
}

export async function addAvailabilityBlock(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const parking_space_id = formData.get('parking_space_id') as string
  const start_at = formData.get('start_at') as string
  const end_at = formData.get('end_at') as string
  const reason = (formData.get('reason') as string || '').trim() || null

  if (!parking_space_id) return { error: 'Listing id is required' }
  if (!start_at || !end_at) return { error: 'Start and end date/time are required' }
  if (new Date(end_at) <= new Date(start_at)) {
    return { error: 'End must be after start' }
  }

  const { data: space } = await supabase
    .from('parking_spaces')
    .select('host_id')
    .eq('id', parking_space_id)
    .single()

  if (!space || space.host_id !== user.id) {
    return { error: 'You do not own this listing' }
  }

  const { error } = await supabase.from('availability_blocks').insert({
    parking_space_id,
    start_at: new Date(start_at).toISOString(),
    end_at: new Date(end_at).toISOString(),
    reason,
  })

  if (error) return { error: error.message }

  revalidatePath(`/host/listings/${parking_space_id}`)
  revalidatePath(`/parking/${parking_space_id}`)
  return { success: 'Block added' }
}

export async function deleteAvailabilityBlock(blockId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: block } = await supabase
    .from('availability_blocks')
    .select('id, parking_space_id, parking_spaces(host_id)')
    .eq('id', blockId)
    .single()

  if (!block) return { error: 'Block not found' }
  const hostId = (block as any).parking_spaces?.host_id
  if (hostId !== user.id) return { error: 'You do not own this listing' }

  const { error } = await supabase
    .from('availability_blocks')
    .delete()
    .eq('id', blockId)

  if (error) return { error: error.message }

  revalidatePath(`/host/listings/${block.parking_space_id}`)
  revalidatePath(`/parking/${block.parking_space_id}`)
  return { success: 'Block removed' }
}