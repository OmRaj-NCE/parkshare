import { describe, it, expect } from 'vitest'
import {
  ALLOWED_TRANSITIONS,
  canTransition,
  assertTransition,
  isTerminal,
} from '@/lib/booking/transitions'
import type { BookingStatus } from '@/lib/booking/status'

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

describe('booking transitions', () => {
  describe('canTransition', () => {
    it('allows confirmed -> checked_in', () => {
      expect(canTransition('confirmed', 'checked_in')).toBe(true)
    })

    it('allows checked_in -> completed', () => {
      expect(canTransition('checked_in', 'completed')).toBe(true)
    })

    it('allows pending_host_approval -> awaiting_payment', () => {
      expect(canTransition('pending_host_approval', 'awaiting_payment')).toBe(true)
    })

    it('allows awaiting_payment -> confirmed', () => {
      expect(canTransition('awaiting_payment', 'confirmed')).toBe(true)
    })

    it('blocks completed -> confirmed', () => {
      expect(canTransition('completed', 'confirmed')).toBe(false)
    })

    it('blocks cancelled -> any status', () => {
      for (const status of ALL_STATUSES) {
        expect(canTransition('cancelled', status)).toBe(false)
      }
    })

    it('blocks expired -> any status', () => {
      for (const status of ALL_STATUSES) {
        expect(canTransition('expired', status)).toBe(false)
      }
    })

    it('allows confirmed -> cancelled', () => {
      expect(canTransition('confirmed', 'cancelled')).toBe(true)
    })

    it('allows confirmed -> disputed', () => {
      expect(canTransition('confirmed', 'disputed')).toBe(true)
    })
  })

  describe('assertTransition', () => {
    it('returns null for a valid transition', () => {
      expect(assertTransition('confirmed', 'checked_in')).toBeNull()
    })

    it('returns an error message for an invalid transition', () => {
      const error = assertTransition('completed', 'confirmed')
      expect(error).not.toBeNull()
      expect(error).toContain('completed')
      expect(error).toContain('confirmed')
    })
  })

  describe('isTerminal', () => {
    it('returns true for completed, cancelled, expired', () => {
      expect(isTerminal('completed')).toBe(true)
      expect(isTerminal('cancelled')).toBe(true)
      expect(isTerminal('expired')).toBe(true)
    })

    it('returns false for active statuses', () => {
      expect(isTerminal('pending_host_approval')).toBe(false)
      expect(isTerminal('awaiting_payment')).toBe(false)
      expect(isTerminal('confirmed')).toBe(false)
      expect(isTerminal('checked_in')).toBe(false)
      expect(isTerminal('disputed')).toBe(false)
    })
  })

  describe('ALLOWED_TRANSITIONS completeness', () => {
    it('has an entry for every booking status', () => {
      for (const status of ALL_STATUSES) {
        expect(ALLOWED_TRANSITIONS[status]).toBeDefined()
        expect(Array.isArray(ALLOWED_TRANSITIONS[status])).toBe(true)
      }
    })

    it('terminal statuses have no outgoing transitions', () => {
      expect(ALLOWED_TRANSITIONS.completed).toEqual([])
      expect(ALLOWED_TRANSITIONS.cancelled).toEqual([])
      expect(ALLOWED_TRANSITIONS.expired).toEqual([])
    })

    it('every transition target is a valid status', () => {
      for (const status of ALL_STATUSES) {
        for (const target of ALLOWED_TRANSITIONS[status]) {
          expect(ALL_STATUSES).toContain(target)
        }
      }
    })
  })
})