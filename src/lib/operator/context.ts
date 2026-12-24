import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'

export type OperatorContext = {
  user: { id: string; email?: string }
  operator: {
    id: string
    owner_id: string
    business_name: string
    verification_status: string
  }
  isOwner: boolean
  permissionLevel: 'owner' | 'manager' | 'staff'
}

/**
 * Returns the operator this user owns or is staff for.
 * Returns null if the user has neither (needs onboarding).
 */
export async function getOperatorContext(): Promise<OperatorContext | null> {
  const user = await requireAuth()
  const supabase = await createClient()

  // Owner?
  const { data: owned } = await supabase
    .from('operators')
    .select('id, owner_id, business_name, verification_status')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (owned) {
    return { user, operator: owned, isOwner: true, permissionLevel: 'owner' }
  }

  // Staff?
  const { data: staff } = await supabase
    .from('operator_staff')
    .select('permission_level, operators(id, owner_id, business_name, verification_status)')
    .eq('user_id', user.id)
    .maybeSingle()

  if (staff && (staff as any).operators) {
    return {
      user,
      operator: (staff as any).operators,
      isOwner: false,
      permissionLevel: staff.permission_level as 'manager' | 'staff',
    }
  }

  return null
}