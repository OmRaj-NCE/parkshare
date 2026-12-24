'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * Logs an audit event. Safe to call for any authenticated user —
 * the audit_logs RLS policy restricts reads to admin only.
 */
export async function logAudit(
  action: string,
  targetType: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  await supabase.from('audit_logs').insert({
    actor_id: user?.id ?? null,
    action,
    target_type: targetType,
    target_id: targetId,
    metadata,
  })
}