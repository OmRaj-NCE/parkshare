'use server'

import { createClient } from '@/lib/supabase/server'

export async function recordTestRefund(
  bookingId: string,
  amount: number,
  reason: string
): Promise<{ error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.rpc('record_test_refund', {
    p_booking_id: bookingId,
    p_amount: amount,
    p_reason: reason,
  })

  if (error) return { error: error.message }
  return {}
}