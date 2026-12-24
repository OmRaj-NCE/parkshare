'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const ALLOWED_KEYS = [
  'commission_percent',
  'hold_duration_minutes',
  'otp_expiry_minutes',
  'cancellation_window_hours',
]

export async function updatePlatformSetting(key: string, value: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  if (!ALLOWED_KEYS.includes(key)) {
    return { error: 'Setting key not allowed' }
  }

  const numValue = Number(value)
  if (isNaN(numValue) || numValue < 0) {
    return { error: 'Value must be a non-negative number' }
  }

  // Verify admin role (RLS policy also enforces, but check for clear error)
  const { data: role } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle()

  if (!role) return { error: 'Admin access required' }

  const { error } = await supabase
    .from('platform_settings')
    .update({ value: JSON.stringify(numValue) })
    .eq('key', key)

  if (error) return { error: error.message }

  // Log the change
  await supabase.from('audit_logs').insert({
    actor_id: user.id,
    action: 'setting_updated',
    target_type: 'platform_setting',
    metadata: { key, new_value: numValue },
  })

  revalidatePath('/admin/settings')
  revalidatePath('/admin/audit-logs')
  return { success: 'Updated' }
}