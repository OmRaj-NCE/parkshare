'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const full_name = (formData.get('full_name') as string || '').trim()
  const phone = (formData.get('phone') as string || '').trim() || null

  if (!full_name) {
    return { error: 'Full name is required' }
  }

  if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) {
    return { error: 'Please enter a valid phone number' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({ full_name, phone })
    .eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/customer/profile')
  revalidatePath('/customer')
  return { success: 'Profile updated' }
}