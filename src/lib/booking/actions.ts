'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { assertTransition } from './transitions'
import type { BookingStatus } from './status'
import { recordTestRefund } from './refunds'
import { checkRateLimit, userRateLimitKey } from '@/lib/security/rate-limit'
import { bookingSchema } from '@/lib/validation/schemas'
import { ZodError } from 'zod'
import { logAudit } from '@/lib/security/audit'
import { calculateBookingValue, calculateCommission } from './pricing'

type BookingInput = {
  parking_space_id: string
  vehicle_id: string
  start_at: string
  end_at: string
}

// Helper: check if the requested window falls inside weekly availability rules
async function isWithinAvailabilityRules(
  supabase: Awaited<ReturnType<typeof createClient>>,
  parkingSpaceId: string,
  start: Date,
  end: Date
): Promise<{ ok: boolean; reason?: string }> {
  const { data: rules } = await supabase
    .from('availability_rules')
    .select('day_of_week, start_time, end_time')
    .eq('parking_space_id', parkingSpaceId)

  if (!rules || rules.length === 0) {
    // No rules defined: treat as unavailable. Host must set availability.
    return { ok: false, reason: 'Host has not set availability for this space' }
  }

  // Check each calendar day the booking touches
  const cursor = new Date(start)
  cursor.setHours(0, 0, 0, 0)
  const endDay = new Date(end)
  endDay.setHours(0, 0, 0, 0)

  while (cursor <= endDay) {
    const dayOfWeek = cursor.getDay()
    const dayRules = rules.filter((r) => r.day_of_week === dayOfWeek)
    if (dayRules.length === 0) {
      return { ok: false, reason: 'No availability on one of the selected days' }
    }

    // The booking window on this day
    const dayStart = new Date(cursor)
    const dayEnd = new Date(cursor)
    dayEnd.setDate(dayEnd.getDate() + 1)

    const windowStart = start > dayStart ? start : dayStart
    const windowEnd = end < dayEnd ? end : dayEnd

    // Convert window to minutes from midnight
    const windowStartMin = windowStart.getHours() * 60 + windowStart.getMinutes()
    const windowEndMin = windowEnd.getHours() * 60 + windowEnd.getMinutes() || 24 * 60

    // At least one rule must cover the window
    const covered = dayRules.some((r) => {
      const [sh, sm] = r.start_time.split(':').map(Number)
      const [eh, em] = r.end_time.split(':').map(Number)
      const ruleStart = sh * 60 + sm
      const ruleEnd = eh * 60 + em
      return windowStartMin >= ruleStart && windowEndMin <= ruleEnd
    })

    if (!covered) {
      return { ok: false, reason: 'Requested time is outside the host availability' }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  return { ok: true }
}

// Helper: check availability blocks
async function isBlocked(
  supabase: Awaited<ReturnType<typeof createClient>>,
  parkingSpaceId: string,
  start: Date,
  end: Date
): Promise<boolean> {
  const { data: blocks } = await supabase
    .from('availability_blocks')
    .select('start_at, end_at')
    .eq('parking_space_id', parkingSpaceId)

  if (!blocks) return false

  return blocks.some((b) => {
    const bStart = new Date(b.start_at)
    const bEnd = new Date(b.end_at)
    return start < bEnd && end > bStart
  })
}

// Helper: check overlapping confirmed/checked_in bookings
async function hasOverlappingBooking(
  supabase: Awaited<ReturnType<typeof createClient>>,
  parkingSpaceId: string,
  start: Date,
  end: Date
): Promise<boolean> {
  const { data: overlapping } = await supabase
    .from('bookings')
    .select('id')
    .eq('parking_space_id', parkingSpaceId)
    .in('status', ['confirmed', 'checked_in'])
    .lt('start_at', end.toISOString())
    .gt('end_at', start.toISOString())
    .limit(1)

  return (overlapping?.length ?? 0) > 0
}

async function logBookingEvent(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookingId: string,
  eventType: string,
  actorId: string,
  metadata: Record<string, unknown> = {}
) {
  await supabase.from('booking_events').insert({
    booking_id: bookingId,
    event_type: eventType,
    actor_id: actorId,
    metadata,
  })
}

export async function createBooking(input: BookingInput) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Rate limit
  const limitKey = await userRateLimitKey('booking_create')
  const limit = await checkRateLimit(limitKey, 10, 300)
  if (!limit.allowed) {
    return { error: `Too many booking attempts. Please wait ${limit.retryAfterSeconds ?? 60} seconds.` }
  }

  // Validate with Zod
  let parsed
  try {
    parsed = bookingSchema.parse(input)
  } catch (e) {
    if (e instanceof ZodError) {
      return { error: e.issues[0]?.message ?? 'Invalid booking data' }
    }
    return { error: 'Invalid booking data' }
  }

  const { parking_space_id, vehicle_id, start_at, end_at } = parsed

  const start = new Date(start_at)
  const end = new Date(end_at)
  if (start < new Date()) {
    return { error: 'Start time cannot be in the past' }
  }

  // 1. Fetch parking space and check it is active
  const { data: space } = await supabase
    .from('parking_spaces')
    .select('id, host_id, status, vehicle_types, booking_mode, price_per_hour, price_per_day, price_per_week, host_id')
    .eq('id', parking_space_id)
    .single()

  if (!space) return { error: 'Parking space not found' }
  if (space.status !== 'active') return { error: 'This space is not available for booking' }
  if (space.host_id === user.id) return { error: 'You cannot book your own parking space' }

  // 2. Fetch vehicle and check ownership + type compatibility
  const { data: vehicle } = await supabase
    .from('vehicles')
    .select('id, user_id, vehicle_type')
    .eq('id', vehicle_id)
    .single()

  if (!vehicle) return { error: 'Vehicle not found' }
  if (vehicle.user_id !== user.id) return { error: 'This vehicle does not belong to you' }
  if (!space.vehicle_types.includes(vehicle.vehicle_type)) {
    return { error: `This space does not accept ${vehicle.vehicle_type}` }
  }

  // 3. Check availability rules
  const ruleCheck = await isWithinAvailabilityRules(supabase, parking_space_id, start, end)
  if (!ruleCheck.ok) return { error: ruleCheck.reason ?? 'Not available' }

  // 4. Check availability blocks
  if (await isBlocked(supabase, parking_space_id, start, end)) {
    return { error: 'The space is blocked for part of the selected period' }
  }

  // 5. Check overlapping confirmed bookings
  if (await hasOverlappingBooking(supabase, parking_space_id, start, end)) {
    return { error: 'The space is already booked for part of the selected period' }
  }

  // 6. Compute pricing
  const bookingValue = calculateBookingValue(
    start,
    end,
    Number(space.price_per_hour),
    Number(space.price_per_day),
    Number(space.price_per_week)
  )

  // 7. Commission from platform settings
  const { data: setting } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'commission_percent')
    .single()
  const commissionPercent = setting ? Number(setting.value) : 15
  const { platformCommission, hostEarnings } = calculateCommission(bookingValue, commissionPercent)

  // 8. Determine initial status
  const isInstant = space.booking_mode === 'instant'
  const initialStatus = isInstant ? 'awaiting_payment' : 'pending_host_approval'

  // 9. Hold expiry
  let holdExpiresAt: string | null = null
  if (isInstant) {
    const { data: holdSetting } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'hold_duration_minutes')
      .single()
    const holdMinutes = holdSetting ? Number(holdSetting.value) : 15
    holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000).toISOString()
  }

  // 10. Insert booking
  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      parking_space_id,
      customer_id: user.id,
      vehicle_id,
      start_at: start.toISOString(),
      end_at: end.toISOString(),
      booking_value: bookingValue,
      platform_commission: platformCommission,
      host_earnings: hostEarnings,
      status: initialStatus,
      hold_expires_at: holdExpiresAt,
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  await logBookingEvent(supabase, booking.id, 'created', user.id, {
    status: initialStatus,
    booking_value: bookingValue,
  })

  await logAudit('booking_created', 'booking', booking.id, {
    parking_space_id,
    booking_value: bookingValue,
    booking_mode: space.booking_mode,
  })

  revalidatePath('/customer/bookings')
  revalidatePath(`/parking/${parking_space_id}`)
  return { success: true, bookingId: booking.id, status: initialStatus }
}

export async function confirmBookingPayment(bookingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('id, customer_id, parking_space_id, status, hold_expires_at, start_at, end_at')
    .eq('id', bookingId)
    .single()

  if (!booking) return { error: 'Booking not found' }
  if (booking.customer_id !== user.id) return { error: 'This is not your booking' }

  const transitionError = assertTransition(booking.status as BookingStatus, 'confirmed')
  if (transitionError) return { error: transitionError }

  if (booking.hold_expires_at && new Date(booking.hold_expires_at) < new Date()) {
    return { error: 'The payment window has expired. Please start a new booking.' }
  }

  // Re-check overlap before confirming (the database constraint is the final guard)
  if (await hasOverlappingBooking(
    supabase, booking.parking_space_id,
    new Date(booking.start_at), new Date(booking.end_at)
  )) {
    return { error: 'The space was booked by someone else while you were paying. Please choose another time.' }
  }

  const { data: updated, error } = await supabase
    .from('bookings')
    .update({ status: 'confirmed', hold_expires_at: null })
    .eq('id', bookingId)
    .eq('customer_id', user.id)
    .eq('status', 'awaiting_payment')
    .select('id')

  if (error) {
    // If the exclusion constraint fired, give a friendlier message
    if (error.message.includes('no_overlapping_active_bookings')) {
      return { error: 'The space was booked by someone else. Please choose another time.' }
    }
    return { error: error.message }
  }

  if (!updated || updated.length === 0) {
    return { error: 'The booking status changed while confirming. Please refresh.' }
  }

  await logBookingEvent(supabase, bookingId, 'payment_confirmed_test_mode', user.id)

  revalidatePath('/customer/bookings')
  revalidatePath(`/parking/${booking.parking_space_id}`)
  return { success: 'Booking confirmed' }
}

export async function approveBooking(bookingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('id, customer_id, parking_space_id, status')
    .eq('id', bookingId)
    .single()

  if (!booking) return { error: 'Booking not found' }

  // Check host owns the space
  const { data: space } = await supabase
    .from('parking_spaces')
    .select('host_id')
    .eq('id', booking.parking_space_id)
    .single()

  if (!space || space.host_id !== user.id) {
    return { error: 'You do not own this listing' }
  }

  const transitionError = assertTransition(booking.status as BookingStatus, 'awaiting_payment')
  if (transitionError) return { error: transitionError }

  // Set payment window (30 minutes by default)
  const { data: holdSetting } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'hold_duration_minutes')
    .single()
  const holdMinutes = holdSetting ? Number(holdSetting.value) : 15
  const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000).toISOString()

  const { error } = await supabase
    .from('bookings')
    .update({ status: 'awaiting_payment', hold_expires_at: holdExpiresAt })
    .eq('id', bookingId)

  if (error) return { error: error.message }

  await logBookingEvent(supabase, bookingId, 'host_approved', user.id)
  revalidatePath('/host/bookings')
  return { success: 'Booking approved' }
}

export async function rejectBooking(bookingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('id, parking_space_id, status')
    .eq('id', bookingId)
    .single()

  if (!booking) return { error: 'Booking not found' }

  const { data: space } = await supabase
    .from('parking_spaces')
    .select('host_id')
    .eq('id', booking.parking_space_id)
    .single()

  if (!space || space.host_id !== user.id) {
    return { error: 'You do not own this listing' }
  }

  const transitionError = assertTransition(booking.status as BookingStatus, 'cancelled')
  if (transitionError) return { error: transitionError }

  const { error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', hold_expires_at: null })
    .eq('id', bookingId)

  if (error) return { error: error.message }

  await logBookingEvent(supabase, bookingId, 'host_rejected', user.id)
  revalidatePath('/host/bookings')
  return { success: 'Booking rejected' }
}

export async function cancelBooking(bookingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: booking } = await supabase
    .from('bookings')
    .select('id, customer_id, parking_space_id, status, booking_value, start_at')
    .eq('id', bookingId)
    .single()

  if (!booking) return { error: 'Booking not found' }

  const isCustomer = booking.customer_id === user.id
  const { data: space } = await supabase
    .from('parking_spaces')
    .select('host_id')
    .eq('id', booking.parking_space_id)
    .single()
  const isHost = space?.host_id === user.id

  if (!isCustomer && !isHost) {
    return { error: 'You cannot cancel this booking' }
  }

  const transitionError = assertTransition(booking.status as BookingStatus, 'cancelled')
  if (transitionError) return { error: transitionError }

  const previousStatus = booking.status

  // Cancellation window check
  const { data: windowSetting } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'cancellation_window_hours')
    .single()
  const windowHours = windowSetting ? Number(windowSetting.value) : 24
  const hoursUntilStart = (new Date(booking.start_at).getTime() - Date.now()) / (1000 * 60 * 60)
  const insideWindow = hoursUntilStart >= windowHours

  const { error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', hold_expires_at: null })
    .eq('id', bookingId)

  if (error) return { error: error.message }

  // Record refund in test mode if the booking had reached payment
  let refundNote: string | null = null
  if (previousStatus === 'confirmed' || previousStatus === 'awaiting_payment') {
    const refundResult = await recordTestRefund(
      bookingId,
      Number(booking.booking_value),
      isCustomer ? 'customer_cancelled' : 'host_cancelled'
    )
    if (refundResult.error) {
      refundNote = `Refund recording failed: ${refundResult.error}`
    }
  }

  await logBookingEvent(supabase, bookingId, 'cancelled', user.id, {
    cancelled_by: isCustomer ? 'customer' : 'host',
    previous_status: previousStatus,
    inside_cancellation_window: insideWindow,
    hours_until_start: Math.round(hoursUntilStart * 10) / 10,
    refund_recorded: previousStatus === 'confirmed' || previousStatus === 'awaiting_payment',
    refund_note: refundNote,
  })

  revalidatePath('/customer/bookings')
  revalidatePath('/host/bookings')
  return { success: 'Booking cancelled' }
}