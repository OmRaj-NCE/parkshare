'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { supportTicketSchema } from '@/lib/validation/schemas'
import { ZodError } from 'zod'
import { checkRateLimit, userRateLimitKey } from '@/lib/security/rate-limit'

export async function createSupportTicket(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Rate limit: 5 tickets per hour per user
  const limitKey = await userRateLimitKey('support_ticket')
  const limit = await checkRateLimit(limitKey, 5, 3600)
  if (!limit.allowed) {
    return {
      error: `Too many support tickets. Please wait ${limit.retryAfterSeconds ?? 60} seconds.`,
    }
  }

  // Zod validation
  let parsed
  try {
    parsed = supportTicketSchema.parse({
      subject: formData.get('subject') as string || '',
      description: formData.get('description') as string || '',
      priority: formData.get('priority') as string || 'normal',
    })
  } catch (e) {
    if (e instanceof ZodError) {
      return { error: e.issues[0]?.message ?? 'Invalid ticket data' }
    }
    return { error: 'Invalid ticket data' }
  }

  const { error } = await supabase.from('support_tickets').insert({
    user_id: user.id,
    subject: parsed.subject,
    description: parsed.description,
    priority: parsed.priority,
    status: 'open',
  })

  if (error) return { error: error.message }

  revalidatePath('/customer/support')
  return { success: 'Ticket created' }
}

export async function updateSupportTicket(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const id = formData.get('id') as string
  const status = formData.get('status') as string
  const priority = formData.get('priority') as string
  const assigned_to = (formData.get('assigned_to') as string || '').trim() || null

  if (!id) return { error: 'Ticket id is required' }
  if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
    return { error: 'Invalid status' }
  }
  if (!['low', 'normal', 'high', 'urgent'].includes(priority)) {
    return { error: 'Invalid priority' }
  }

  // Admin check
  const { data: adminCheck } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle()
  if (!adminCheck) return { error: 'Admin access required' }

  // Validate assigned_to is a UUID if provided
  if (assigned_to) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(assigned_to)) {
      return { error: 'Assigned user ID must be a valid UUID' }
    }
  }

  const { error } = await supabase
    .from('support_tickets')
    .update({ status, priority, assigned_to })
    .eq('id', id)

  if (error) return { error: error.message }

  revalidatePath('/admin/support-tickets')
  revalidatePath(`/admin/support-tickets/${id}`)
  return { success: 'Ticket updated' }
}