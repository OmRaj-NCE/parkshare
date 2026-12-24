import { describe, it, expect } from 'vitest'
import {
  vehicleSchema,
  bookingSchema,
  disputeSchema,
  supportTicketSchema,
  availabilityRuleSchema,
  parkingSpaceSchema,
} from '@/lib/validation/schemas'

// Valid RFC 4122 UUID v4 fixtures for tests
const SPACE_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'
const VEHICLE_ID = 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e'
const BOOKING_ID = 'c3d4e5f6-a7b8-4c9d-8e1f-2a3b4c5d6e7f'

describe('vehicleSchema', () => {
  const valid = {
    vehicle_type: 'car',
    registration_number: 'br01ab1234',
    make: 'Maruti',
    model: 'Swift',
    color: 'White',
  }

  it('accepts a valid vehicle', () => {
    expect(() => vehicleSchema.parse(valid)).not.toThrow()
  })

  it('uppercases the registration number', () => {
    const parsed = vehicleSchema.parse(valid)
    expect(parsed.registration_number).toBe('BR01AB1234')
  })

  it('rejects an invalid vehicle type', () => {
    expect(() =>
      vehicleSchema.parse({ ...valid, vehicle_type: 'truck' })
    ).toThrow()
  })

  it('rejects a short registration number', () => {
    expect(() =>
      vehicleSchema.parse({ ...valid, registration_number: 'BR' })
    ).toThrow()
  })

  it('accepts empty optional fields', () => {
    expect(() =>
      vehicleSchema.parse({
        vehicle_type: 'car',
        registration_number: 'BR01AB1234',
        make: '',
        model: '',
        color: '',
      })
    ).not.toThrow()
  })
})

describe('bookingSchema', () => {
  const valid = {
    parking_space_id: SPACE_ID,
    vehicle_id: VEHICLE_ID,
    start_at: '2027-01-10T10:00:00Z',
    end_at: '2027-01-10T12:00:00Z',
  }

  it('accepts a valid booking', () => {
    expect(() => bookingSchema.parse(valid)).not.toThrow()
  })

  it('rejects an invalid parking_space_id', () => {
    expect(() =>
      bookingSchema.parse({ ...valid, parking_space_id: 'not-a-uuid' })
    ).toThrow()
  })

  it('rejects an invalid vehicle_id', () => {
    expect(() =>
      bookingSchema.parse({ ...valid, vehicle_id: 'not-a-uuid' })
    ).toThrow()
  })

  it('rejects end before start', () => {
    expect(() =>
      bookingSchema.parse({
        ...valid,
        start_at: '2027-01-10T12:00:00Z',
        end_at: '2027-01-10T10:00:00Z',
      })
    ).toThrow()
  })

  it('rejects end equal to start', () => {
    expect(() =>
      bookingSchema.parse({
        ...valid,
        start_at: '2027-01-10T10:00:00Z',
        end_at: '2027-01-10T10:00:00Z',
      })
    ).toThrow()
  })
})

describe('disputeSchema', () => {
  const valid = {
    booking_id: BOOKING_ID,
    dispute_type: 'damage',
    description: 'There was damage to my bumper.',
  }

  it('accepts a valid dispute', () => {
    expect(() => disputeSchema.parse(valid)).not.toThrow()
  })

  it('rejects a short description', () => {
    expect(() =>
      disputeSchema.parse({ ...valid, description: 'bad' })
    ).toThrow()
  })

  it('rejects an invalid dispute type', () => {
    expect(() =>
      disputeSchema.parse({ ...valid, dispute_type: 'unknown' })
    ).toThrow()
  })
})

describe('supportTicketSchema', () => {
  const valid = {
    subject: 'Booking issue',
    description: 'The address was hard to find.',
    priority: 'normal',
  }

  it('accepts a valid ticket', () => {
    expect(() => supportTicketSchema.parse(valid)).not.toThrow()
  })

  it('rejects a short subject', () => {
    expect(() =>
      supportTicketSchema.parse({ ...valid, subject: 'a' })
    ).toThrow()
  })

  it('rejects a short description', () => {
    expect(() =>
      supportTicketSchema.parse({ ...valid, description: 'short' })
    ).toThrow()
  })

  it('rejects an invalid priority', () => {
    expect(() =>
      supportTicketSchema.parse({ ...valid, priority: 'super' })
    ).toThrow()
  })
})

describe('availabilityRuleSchema', () => {
  const valid = {
    parking_space_id: SPACE_ID,
    day_of_week: 1,
    start_time: '08:00',
    end_time: '20:00',
  }

  it('accepts a valid rule', () => {
    expect(() => availabilityRuleSchema.parse(valid)).not.toThrow()
  })

  it('rejects day > 6', () => {
    expect(() =>
      availabilityRuleSchema.parse({ ...valid, day_of_week: 7 })
    ).toThrow()
  })

  it('rejects end before start', () => {
    expect(() =>
      availabilityRuleSchema.parse({
        ...valid,
        start_time: '20:00',
        end_time: '08:00',
      })
    ).toThrow()
  })
})

describe('parkingSpaceSchema', () => {
  const valid = {
    title: 'Covered parking',
    description: '',
    space_type: 'residential',
    address_line: 'House 12, Bailey Road',
    locality: 'Bailey Road',
    city: 'Patna',
    vehicle_types: ['car'],
    price_per_hour: 20,
    price_per_day: 200,
    price_per_week: 1000,
    booking_mode: 'manual',
  }

  it('accepts a valid space', () => {
    expect(() => parkingSpaceSchema.parse(valid)).not.toThrow()
  })

  it('rejects empty vehicle_types', () => {
    expect(() =>
      parkingSpaceSchema.parse({ ...valid, vehicle_types: [] })
    ).toThrow()
  })

  it('rejects a negative price', () => {
    expect(() =>
      parkingSpaceSchema.parse({ ...valid, price_per_hour: -10 })
    ).toThrow()
  })

  it('rejects an invalid space_type', () => {
    expect(() =>
      parkingSpaceSchema.parse({ ...valid, space_type: 'industrial' })
    ).toThrow()
  })
})