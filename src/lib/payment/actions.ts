'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Test-mode payment initiation.
 *
 * 1. Verifies the booking belongs to the customer and is awaiting_payment.
 * 2. Creates a pending payments row with a unique idempotency key.
 * 3. Calls the webhook route with a simulated success event.
 * 4. The webhook updates the payment and confirms the booking.
 */
export async function initiateTestPayment(bookingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('id, customer_id, status, booking_value, hold_expires_at')
    .eq('id', bookingId)
    .single()

  if (!booking) return { error: 'Booking not found' }
  if (booking.customer_id !== user.id) return { error: 'This is not your booking' }
  if (booking.status !== 'awaiting_payment') {
    return { error: `Cannot pay in status: ${booking.status}` }
  }
  if (booking.hold_expires_at && new Date(booking.hold_expires_at) < new Date()) {
    return { error: 'The payment window has expired. Please start a new booking.' }
  }

  // Check for an existing pending or success payment to avoid duplicates
  const { data: existing } = await supabase
    .from('payments')
    .select('id, status')
    .eq('booking_id', bookingId)
    .in('status', ['pending', 'success'])
    .limit(1)

  if (existing && existing.length > 0) {
    return { error: 'A payment is already in progress or completed for this booking' }
  }

  const gatewayPaymentId = `sim_${bookingId}_${Date.now()}`
  const idempotencyKey = `pay-${bookingId}-${Date.now()}`

  const { data: paymentId, error: payError } = await supabase.rpc('create_test_payment', {
    p_booking_id: bookingId,
    p_gateway_payment_id: gatewayPaymentId,
    p_idempotency_key: idempotencyKey,
  })

  if (payError) {
    if (payError.code === '23505') {
      return { error: 'A payment attempt already exists. Please refresh.' }
    }
    return { error: payError.message }
  }

  const payment = { id: paymentId as string }

  // Call the webhook route to simulate the gateway callback
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  try {
    const response = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gateway_event_id: `evt_${gatewayPaymentId}`,
        event_type: 'payment.success',
        gateway_payment_id: gatewayPaymentId,
        booking_id: bookingId,
        amount: booking.booking_value,
      }),
    })

    if (!response.ok) {
      const text = await response.text()
      return { error: `Webhook call failed: ${text}` }
    }
  } catch (error) {
    return {
      error: `Webhook call failed: ${error instanceof Error ? error.message : 'unknown'}`,
    }
  }

  revalidatePath(`/customer/bookings/${bookingId}`)
  revalidatePath('/customer/bookings')
  return { success: 'Payment completed (test mode)', paymentId: payment.id }
}

/**
 * Verify a payment exists and is successful, then confirm the booking.
 * Replaces the Part 18 confirmBookingPayment shortcut.
 */
export async function verifyPaymentAndConfirm(bookingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('id, customer_id, status')
    .eq('id', bookingId)
    .single()

  if (!booking) return { error: 'Booking not found' }
  if (booking.customer_id !== user.id) return { error: 'This is not your booking' }
  if (booking.status !== 'awaiting_payment') {
    return { error: `Cannot confirm in status: ${booking.status}` }
  }

  const { data: payment } = await supabase
    .from('payments')
    .select('id, status')
    .eq('booking_id', bookingId)
    .eq('status', 'success')
    .limit(1)

  if (!payment || payment.length === 0) {
    return { error: 'No successful payment found for this booking' }
  }

  const { error } = await supabase
    .from('bookings')
    .update({ status: 'confirmed', hold_expires_at: null })
    .eq('id', bookingId)
    .eq('customer_id', user.id)
    .eq('status', 'awaiting_payment')

  if (error) {
    if (error.message.includes('no_overlapping_active_bookings')) {
      return { error: 'The space was booked by someone else. Please choose another time.' }
    }
    return { error: error.message }
  }

  await supabase.from('booking_events').insert({
    booking_id: bookingId,
    event_type: 'payment_confirmed_test_mode',
    actor_id: user.id,
    metadata: { verified_payment: true },
  })

  revalidatePath(`/customer/bookings/${bookingId}`)
  revalidatePath('/customer/bookings')
  return { success: 'Booking confirmed' }
}