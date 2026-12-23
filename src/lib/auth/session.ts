import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export type UserRole = 'customer' | 'host' | 'operator' | 'admin'

export async function getSessionUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getUserRoles(userId: string): Promise<UserRole[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)

  if (error || !data) return []
  return data.map((r) => r.role as UserRole)
}

export async function requireAuth() {
  const user = await getSessionUser()
  if (!user) {
    redirect('/login')
  }
  return user
}

export async function requireRole(role: UserRole) {
  const user = await requireAuth()
  const roles = await getUserRoles(user.id)
  if (!roles.includes(role)) {
    redirect('/')
  }
  return { user, roles }
}

export async function requireAnyRole(allowed: UserRole[]) {
  const user = await requireAuth()
  const roles = await getUserRoles(user.id)
  if (!roles.some((r) => allowed.includes(r))) {
    redirect('/')
  }
  return { user, roles }
}