import { describe, it, expect } from 'vitest'
import { calculateBookingValue, calculateCommission } from '@/lib/booking/pricing'

describe('calculateBookingValue', () => {
  const hourly = 20
  const daily = 200
  const weekly = 1000

  it('uses hourly rate under 24 hours', () => {
    const start = new Date('2027-01-10T10:00:00Z')
    const end = new Date('2027-01-10T13:00:00Z') // 3 hours
    expect(calculateBookingValue(start, end, hourly, daily, weekly)).toBe(60)
  })

  it('uses daily rate at exactly 24 hours', () => {
    const start = new Date('2027-01-10T10:00:00Z')
    const end = new Date('2027-01-11T10:00:00Z')
    expect(calculateBookingValue(start, end, hourly, daily, weekly)).toBe(200)
  })

  it('rounds up partial days', () => {
    const start = new Date('2027-01-10T10:00:00Z')
    const end = new Date('2027-01-11T12:00:00Z') // 26 hours = 1.08 days -> 2 days
    expect(calculateBookingValue(start, end, hourly, daily, weekly)).toBe(400)
  })

  it('uses weekly rate at exactly 7 days', () => {
    const start = new Date('2027-01-10T10:00:00Z')
    const end = new Date('2027-01-17T10:00:00Z')
    expect(calculateBookingValue(start, end, hourly, daily, weekly)).toBe(1000)
  })

  it('rounds up partial weeks', () => {
    const start = new Date('2027-01-10T10:00:00Z')
    const end = new Date('2027-01-18T10:00:00Z') // 8 days
    expect(calculateBookingValue(start, end, hourly, daily, weekly)).toBe(2000)
  })

  it('rounds to 2 decimal places', () => {
    const start = new Date('2027-01-10T10:00:00Z')
    const end = new Date('2027-01-10T10:20:00Z') // 20 min = 0.333h * 20 = 6.666...
    expect(calculateBookingValue(start, end, hourly, daily, weekly)).toBe(6.67)
  })
})

describe('calculateCommission', () => {
  it('calculates 15% commission', () => {
    const result = calculateCommission(200, 15)
    expect(result.platformCommission).toBe(30)
    expect(result.hostEarnings).toBe(170)
  })

  it('calculates 10% commission', () => {
    const result = calculateCommission(1000, 10)
    expect(result.platformCommission).toBe(100)
    expect(result.hostEarnings).toBe(900)
  })

  it('handles 0% commission', () => {
    const result = calculateCommission(200, 0)
    expect(result.platformCommission).toBe(0)
    expect(result.hostEarnings).toBe(200)
  })

  it('rounds to 2 decimals', () => {
    const result = calculateCommission(199.99, 15)
    expect(result.platformCommission).toBe(30)
    expect(result.hostEarnings).toBe(169.99)
  })

  it('handles fractional commission percent', () => {
    const result = calculateCommission(200, 12.5)
    expect(result.platformCommission).toBe(25)
    expect(result.hostEarnings).toBe(175)
  })
})