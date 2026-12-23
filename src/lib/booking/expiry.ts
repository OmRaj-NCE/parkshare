'use server'

import { createClient } from '@/lib/supabase/server'

export async function expireStaleHolds(): Promise<number> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('expire_stale_holds')

  if (error) {
    // Do not throw — a failed cleanup should not break page load
    console.error('expire_stale_holds failed:', error.message)
    return 0
  }

  return typeof data === 'number' ? data : 0
}