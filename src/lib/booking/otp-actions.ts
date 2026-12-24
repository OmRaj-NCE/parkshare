'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { checkRateLimit, userRateLimitKey } from '@/lib/security/rate-limit'
import { logAudit } from '@/lib/security/audit'

export async function generateBookingCode(
  bookingId: string,
  purpose: 'entry' | 'exit'
): Promise<{ code?: string; expiresAt?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data, error } = await supabase.rpc('generate_booking_code', {
    p_booking_id: bookingId,
    p_purpose: purpose,
  })

  if (error) return { error: error.message }

  const result = data as { code: string; expires_at: string } | null
  if (!result) return { error: 'Could not generate code' }

  revalidatePath(`/customer/bookings/${bookingId}`)
  return { code: result.code, expiresAt: result.expires_at }
}

export async function verifyBookingCode(
  bookingId: string,
  purpose: 'entry' | 'exit',
  code: string
): Promise<{ success?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const limitKey = await userRateLimitKey('otp_verify', bookingId)
  const limit = await checkRateLimit(limitKey, 10, 300) // 10 per 5 minutes
  if (!limit.allowed) {
    return { error: `Too many verification attempts. Please wait ${limit.retryAfterSeconds ?? 60} seconds.` }
  }

  if (!/^\d{6}$/.test(code)) {
    return { error: 'Code must be 6 digits' }
  }

  const { data, error } = await supabase.rpc('verify_booking_code', {
    p_booking_id: bookingId,
    p_purpose: purpose,
    p_code: code,
  })

  if (error) {
    // Postgres exceptions come back as error.message with the RAISE text
    await logAudit('otp_verify_failed', 'booking', bookingId, {
      purpose,
      error: error.message,
    })
    return { error: error.message }
  }

  revalidatePath(`/host/bookings/${bookingId}`)
  revalidatePath(`/customer/bookings/${bookingId}`)
  revalidatePath('/customer/bookings')
  revalidatePath('/host/bookings')

  return { success: purpose === 'entry' ? 'Entry verified' : 'Exit verified' }
}