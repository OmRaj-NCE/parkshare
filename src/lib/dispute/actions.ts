'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { checkRateLimit, userRateLimitKey } from '@/lib/security/rate-limit'
import { disputeSchema } from '@/lib/validation/schemas'
import { ZodError } from 'zod'

export async function openDispute(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Rate limit
  const limitKey = await userRateLimitKey('dispute_open')
  const limit = await checkRateLimit(limitKey, 5, 3600)
  if (!limit.allowed) {
    return { error: `Too many dispute attempts. Please wait ${limit.retryAfterSeconds ?? 60} seconds.` }
  }

  let parsed
  try {
    parsed = disputeSchema.parse({
      booking_id: formData.get('booking_id') as string,
      dispute_type: formData.get('dispute_type') as string,
      description: formData.get('description') as string || '',
    })
  } catch (e) {
    if (e instanceof ZodError) {
      return { error: e.issues[0]?.message ?? 'Invalid dispute data' }
    }
    return { error: 'Invalid dispute data' }
  }

  const { data, error } = await supabase.rpc('open_dispute', {
    p_booking_id: parsed.booking_id,
    p_dispute_type: parsed.dispute_type,
    p_description: parsed.description,
  })

  if (error) return { error: error.message }

  revalidatePath(`/customer/bookings/${parsed.booking_id}`)
  revalidatePath(`/host/bookings/${parsed.booking_id}`)
  return { success: 'Dispute opened', disputeId: data as string }
}

export async function resolveDispute(
  disputeId: string,
  outcome: 'refund_customer' | 'release_to_host' | 'reject_dispute',
  resolutionNotes: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  if (!resolutionNotes || resolutionNotes.trim().length < 5) {
    return { error: 'Resolution notes must be at least 5 characters' }
  }

  const { data, error } = await supabase.rpc('resolve_dispute', {
    p_dispute_id: disputeId,
    p_outcome: outcome,
    p_resolution_notes: resolutionNotes.trim(),
  })

  if (error) return { error: error.message }

  revalidatePath('/admin/disputes')
  revalidatePath(`/admin/disputes/${disputeId}`)

  const result = data as { booking_status: string } | null
  return {
    success: `Dispute ${outcome === 'reject_dispute' ? 'rejected' : 'resolved'}. Booking is now ${result?.booking_status ?? 'updated'}.`,
  }
}