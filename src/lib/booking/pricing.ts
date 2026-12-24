/**
 * Calculates the total booking value for a time window.
 *
 * Pricing tiers (matching the original inline logic in createBooking):
 * - Under 24 hours: hourly rate × duration
 * - 1 to 7 days: daily rate × ceil(days)
 * - 7+ days: weekly rate × ceil(weeks)
 *
 * Result is rounded to 2 decimal places.
 */
export function calculateBookingValue(
  start: Date,
  end: Date,
  pricePerHour: number,
  pricePerDay: number,
  pricePerWeek: number
): number {
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60)
  const durationDays = durationHours / 24
  const durationWeeks = durationDays / 7

  let value: number
  if (durationHours < 24) {
    value = durationHours * pricePerHour
  } else if (durationDays < 7) {
    value = Math.ceil(durationDays) * pricePerDay
  } else {
    value = Math.ceil(durationWeeks) * pricePerWeek
  }
  return Math.round(value * 100) / 100
}

export function calculateCommission(
  bookingValue: number,
  commissionPercent: number
): { platformCommission: number; hostEarnings: number } {
  const platformCommission = Math.round(bookingValue * (commissionPercent / 100) * 100) / 100
  const hostEarnings = Math.round((bookingValue - platformCommission) * 100) / 100
  return { platformCommission, hostEarnings }
}