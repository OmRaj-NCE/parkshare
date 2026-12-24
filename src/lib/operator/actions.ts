'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createOperator(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const business_name = (formData.get('business_name') as string || '').trim()
  const contact_email = (formData.get('contact_email') as string || '').trim() || null
  const contact_phone = (formData.get('contact_phone') as string || '').trim() || null

  if (!business_name) return { error: 'Business name is required' }

  // Check the user does not already own an operator
  const { data: existing } = await supabase
    .from('operators')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (existing) return { error: 'You already own an operator account' }

  const { error } = await supabase.from('operators').insert({
    owner_id: user.id,
    business_name,
    contact_email,
    contact_phone,
    verification_status: 'pending',
  })

  if (error) return { error: error.message }

  revalidatePath('/operator')
  return { success: 'Operator account created' }
}

export async function createFacility(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const name = (formData.get('name') as string || '').trim()
  const address_line = (formData.get('address_line') as string || '').trim()
  const locality = (formData.get('locality') as string || '').trim()
  const city = (formData.get('city') as string || 'Patna').trim()
  const latitude = formData.get('latitude') ? Number(formData.get('latitude')) : null
  const longitude = formData.get('longitude') ? Number(formData.get('longitude')) : null

  if (!name) return { error: 'Name is required' }
  if (!address_line) return { error: 'Address is required' }
  if (!locality) return { error: 'Locality is required' }

  // Find the operator this user owns
  const { data: operator } = await supabase
    .from('operators')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (!operator) return { error: 'You do not own an operator account' }

  const { error } = await supabase.from('facilities').insert({
    operator_id: operator.id,
    name,
    address_line,
    locality,
    city,
    latitude,
    longitude,
    verification_status: 'pending',
  })

  if (error) return { error: error.message }

  revalidatePath('/operator/facilities')
  return { success: 'Facility created' }
}

export async function updateFacility(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const id = formData.get('id') as string
  const name = (formData.get('name') as string || '').trim()
  const address_line = (formData.get('address_line') as string || '').trim()
  const locality = (formData.get('locality') as string || '').trim()
  const city = (formData.get('city') as string || 'Patna').trim()

  if (!id) return { error: 'Facility id is required' }
  if (!name) return { error: 'Name is required' }
  if (!address_line) return { error: 'Address is required' }
  if (!locality) return { error: 'Locality is required' }

  const { error } = await supabase
    .from('facilities')
    .update({ name, address_line, locality, city })
    .eq('id', id)
    .eq('operator_id', (await supabase.from('operators').select('id').eq('owner_id', user.id).single()).data?.id ?? '')

  if (error) return { error: error.message }

  revalidatePath(`/operator/facilities/${id}`)
  revalidatePath('/operator/facilities')
  return { success: 'Facility updated' }
}

export async function createFacilitySlot(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const facility_id = formData.get('facility_id') as string
  const slot_label = (formData.get('slot_label') as string || '').trim()
  const slot_type = formData.get('slot_type') as string
  const parking_space_id = (formData.get('parking_space_id') as string || '').trim() || null

  if (!facility_id) return { error: 'Facility id is required' }
  if (!slot_label) return { error: 'Slot label is required' }
  if (!['two_wheeler', 'car', 'suv', 'van', 'commercial'].includes(slot_type)) {
    return { error: 'Invalid slot type' }
  }

  // Verify facility belongs to this operator
  const { data: operator } = await supabase
    .from('operators')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (!operator) return { error: 'You do not own an operator account' }

  const { data: facility } = await supabase
    .from('facilities')
    .select('id, operator_id')
    .eq('id', facility_id)
    .single()

  if (!facility || facility.operator_id !== operator.id) {
    return { error: 'You do not own this facility' }
  }

  // If parking_space_id provided, verify the host owns it (operator owner = host)
  if (parking_space_id) {
    const { data: space } = await supabase
      .from('parking_spaces')
      .select('host_id')
      .eq('id', parking_space_id)
      .single()
    if (!space || space.host_id !== user.id) {
      return { error: 'Parking space not owned by you' }
    }
  }

  const { error } = await supabase.from('facility_slots').insert({
    facility_id,
    slot_label,
    slot_type,
    parking_space_id,
    status: 'available',
  })

  if (error) {
    if (error.code === '23505') return { error: 'A slot with that label already exists in this facility' }
    return { error: error.message }
  }

  revalidatePath(`/operator/facilities/${facility_id}`)
  return { success: 'Slot added' }
}

export async function deleteFacilitySlot(slotId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: slot } = await supabase
    .from('facility_slots')
    .select('facility_id, facilities(operator_id, operators(owner_id))')
    .eq('id', slotId)
    .single()

  if (!slot) return { error: 'Slot not found' }
  const ownerId = (slot as any).facilities?.operators?.owner_id
  if (ownerId !== user.id) return { error: 'You do not own this slot' }

  const { error } = await supabase.from('facility_slots').delete().eq('id', slotId)
  if (error) return { error: error.message }

  revalidatePath(`/operator/facilities/${slot.facility_id}`)
  return { success: 'Slot deleted' }
}

export async function addStaff(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const user_id = (formData.get('user_id') as string || '').trim()
  const permission_level = (formData.get('permission_level') as string) || 'staff'

  if (!user_id) return { error: 'User ID is required' }
  if (!['staff', 'manager'].includes(permission_level)) {
    return { error: 'Invalid permission level' }
  }

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuidRegex.test(user_id)) return { error: 'User ID must be a valid UUID' }
  if (user_id === user.id) return { error: 'You cannot add yourself as staff' }

  // Verify the target user has a profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user_id)
    .maybeSingle()
  if (!profile) return { error: 'No user found with that ID' }

  const { data: operator } = await supabase
    .from('operators')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (!operator) return { error: 'You do not own an operator account' }

  const { error } = await supabase.from('operator_staff').insert({
    operator_id: operator.id,
    user_id,
    permission_level,
  })

  if (error) {
    if (error.code === '23505') return { error: 'That user is already staff for this operator' }
    return { error: error.message }
  }

  revalidatePath('/operator/staff')
  return { success: 'Staff added' }
}

export async function removeStaff(staffId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: staff } = await supabase
    .from('operator_staff')
    .select('operator_id, operators(owner_id)')
    .eq('id', staffId)
    .single()

  if (!staff) return { error: 'Staff record not found' }
  const ownerId = (staff as any).operators?.owner_id
  if (ownerId !== user.id) return { error: 'You do not own this staff record' }

  const { error } = await supabase.from('operator_staff').delete().eq('id', staffId)
  if (error) return { error: error.message }

  revalidatePath('/operator/staff')
  return { success: 'Staff removed' }
}