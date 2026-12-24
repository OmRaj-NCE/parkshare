'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function adminSetRole(
  userId: string,
  role: 'customer' | 'host' | 'operator' | 'admin',
  grant: boolean
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('admin_set_role', {
    p_user_id: userId,
    p_role: role,
    p_grant: grant,
  })

  if (error) return { error: error.message }

  revalidatePath('/admin/users')
  revalidatePath('/admin/audit-logs')
  return { success: `${grant ? 'Granted' : 'Revoked'} ${role}` }
}

export async function adminVerifyOperator(
  operatorId: string,
  status: 'verified' | 'rejected' | 'pending'
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.rpc('admin_verify_operator', {
    p_operator_id: operatorId,
    p_status: status,
  })

  if (error) return { error: error.message }

  revalidatePath('/admin/operators')
  revalidatePath('/admin/audit-logs')
  return { success: `Operator ${status}` }
}

export async function adminVerifyFacility(
  facilityId: string,
  status: 'verified' | 'rejected' | 'pending'
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.rpc('admin_verify_facility', {
    p_facility_id: facilityId,
    p_status: status,
  })

  if (error) return { error: error.message }

  revalidatePath('/admin/operators')
  revalidatePath('/admin/audit-logs')
  return { success: `Facility ${status}` }
}

export async function adminSetListingStatus(
  spaceId: string,
  status: 'pending_verification' | 'active' | 'paused' | 'rejected',
  reason?: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.rpc('admin_set_listing_status', {
    p_space_id: spaceId,
    p_status: status,
    p_reason: reason ?? null,
  })

  if (error) return { error: error.message }

  revalidatePath('/admin/listings')
  revalidatePath('/admin/audit-logs')
  return { success: `Listing set to ${status}` }
}