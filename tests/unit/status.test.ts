import { describe, it, expect } from 'vitest'
import { STATUS_LABELS, STATUS_VARIANTS, type BookingStatus } from '@/lib/booking/status'

const ALL_STATUSES: BookingStatus[] = [
  'pending_host_approval',
  'awaiting_payment',
  'confirmed',
  'checked_in',
  'completed',
  'cancelled',
  'expired',
  'disputed',
]

describe('booking status metadata', () => {
  it('has a label for every status', () => {
    for (const status of ALL_STATUSES) {
      expect(STATUS_LABELS[status]).toBeDefined()
      expect(typeof STATUS_LABELS[status]).toBe('string')
      expect(STATUS_LABELS[status].length).toBeGreaterThan(0)
    }
  })

  it('has a variant for every status', () => {
    const validVariants = ['neutral', 'success', 'warning', 'danger', 'info']
    for (const status of ALL_STATUSES) {
      expect(STATUS_VARIANTS[status]).toBeDefined()
      expect(validVariants).toContain(STATUS_VARIANTS[status])
    }
  })
})