import { z } from 'zod'

// Reusable field schemas
const uuidSchema = z.string().uuid('Must be a valid UUID')
const emailSchema = z.string().email('Invalid email').max(254)
const phoneSchema = z.string().regex(/^[0-9+\-\s]{7,15}$/, 'Invalid phone number').optional().or(z.literal(''))
const nonEmptyText = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} must be at least ${min} characters`).max(max, `${label} must be at most ${max} characters`)

// Vehicle
export const vehicleSchema = z.object({
  vehicle_type: z.enum(['two_wheeler', 'car', 'suv', 'van', 'commercial']),
  registration_number: z.string().trim().min(4, 'Registration number is too short').max(20, 'Registration number is too long').toUpperCase(),
  make: z.string().trim().max(60).optional().or(z.literal('')),
  model: z.string().trim().max(60).optional().or(z.literal('')),
  color: z.string().trim().max(30).optional().or(z.literal('')),
})

// Profile
export const profileSchema = z.object({
  full_name: nonEmptyText(2, 80, 'Full name'),
  phone: phoneSchema,
})

// Parking space
export const parkingSpaceSchema = z.object({
  title: nonEmptyText(3, 120, 'Title'),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  space_type: z.enum(['residential', 'commercial']),
  address_line: nonEmptyText(5, 200, 'Address'),
  locality: nonEmptyText(2, 80, 'Locality'),
  city: nonEmptyText(2, 80, 'City'),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  vehicle_types: z.array(z.enum(['two_wheeler', 'car', 'suv', 'van', 'commercial'])).min(1, 'Select at least one vehicle type'),
  price_per_hour: z.number().min(0).max(100000),
  price_per_day: z.number().min(0).max(100000),
  price_per_week: z.number().min(0).max(100000),
  booking_mode: z.enum(['instant', 'manual']),
})

// Availability
export const availabilityRuleSchema = z.object({
  parking_space_id: uuidSchema,
  day_of_week: z.number().int().min(0).max(6),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Invalid start time'),
  end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Invalid end time'),
}).refine((data) => data.end_time > data.start_time, {
  message: 'End time must be after start time',
  path: ['end_time'],
})

export const availabilityBlockSchema = z.object({
  parking_space_id: uuidSchema,
  start_at: z.string().min(1, 'Start is required'),
  end_at: z.string().min(1, 'End is required'),
  reason: z.string().trim().max(200).optional().or(z.literal('')),
}).refine((data) => new Date(data.end_at) > new Date(data.start_at), {
  message: 'End must be after start',
  path: ['end_at'],
})

// Booking
export const bookingSchema = z.object({
  parking_space_id: uuidSchema,
  vehicle_id: uuidSchema,
  start_at: z.string().min(1, 'Start is required'),
  end_at: z.string().min(1, 'End is required'),
}).refine((data) => new Date(data.end_at) > new Date(data.start_at), {
  message: 'End time must be after start time',
  path: ['end_at'],
})

// OTP
export const otpCodeSchema = z.string().regex(/^\d{6}$/, 'Code must be 6 digits')

// Dispute
export const disputeSchema = z.object({
  booking_id: uuidSchema,
  dispute_type: z.enum(['damage', 'overstay', 'payment', 'access', 'other']),
  description: nonEmptyText(10, 2000, 'Description'),
})

// Support ticket
export const supportTicketSchema = z.object({
  subject: nonEmptyText(3, 150, 'Subject'),
  description: nonEmptyText(10, 4000, 'Description'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
})

// Operator
export const operatorSchema = z.object({
  business_name: nonEmptyText(2, 120, 'Business name'),
  contact_email: emailSchema.optional().or(z.literal('')),
  contact_phone: phoneSchema,
})

export const facilitySchema = z.object({
  name: nonEmptyText(2, 120, 'Name'),
  address_line: nonEmptyText(5, 200, 'Address'),
  locality: nonEmptyText(2, 80, 'Locality'),
  city: nonEmptyText(2, 80, 'City'),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
})

// Admin
export const adminRoleSchema = z.object({
  user_id: uuidSchema,
  role: z.enum(['customer', 'host', 'operator', 'admin']),
  grant: z.boolean(),
})