'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTOS_PER_LISTING = 8

export async function uploadParkingPhoto(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const parkingSpaceId = formData.get('parking_space_id') as string
  const file = formData.get('photo') as File | null

  if (!parkingSpaceId) return { error: 'Listing id is required' }
  if (!file || file.size === 0) return { error: 'Please choose a photo' }
  if (file.size > MAX_FILE_SIZE) return { error: 'Photo must be 5 MB or smaller' }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { error: 'Only JPEG, PNG, and WebP images are allowed' }
  }

  // Verify the host owns this parking space
  const { data: space, error: spaceError } = await supabase
    .from('parking_spaces')
    .select('id, host_id')
    .eq('id', parkingSpaceId)
    .single()

  if (spaceError || !space) return { error: 'Listing not found' }
  if (space.host_id !== user.id) return { error: 'You do not own this listing' }

  // Check photo count
  const { count } = await supabase
    .from('parking_photos')
    .select('id', { count: 'exact', head: true })
    .eq('parking_space_id', parkingSpaceId)

  if ((count ?? 0) >= MAX_PHOTOS_PER_LISTING) {
    return { error: `Maximum ${MAX_PHOTOS_PER_LISTING} photos per listing` }
  }

  // Build a safe storage path
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg'
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${safeExt}`
  const storagePath = `${user.id}/${parkingSpaceId}/${filename}`

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from('parking-photos')
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) return { error: uploadError.message }

  // Determine if this is the first photo (becomes cover) and display order
  const { data: existing } = await supabase
    .from('parking_photos')
    .select('id, display_order, is_cover')
    .eq('parking_space_id', parkingSpaceId)
    .order('display_order', { ascending: false })
    .limit(1)

  const nextOrder = existing && existing.length > 0 ? (existing[0].display_order ?? 0) + 1 : 0
  const isFirst = (count ?? 0) === 0

  const { error: insertError } = await supabase
    .from('parking_photos')
    .insert({
      parking_space_id: parkingSpaceId,
      storage_path: storagePath,
      display_order: nextOrder,
      is_cover: isFirst,
    })

  if (insertError) {
    // Clean up the uploaded file if metadata insert failed
    await supabase.storage.from('parking-photos').remove([storagePath])
    return { error: insertError.message }
  }

  revalidatePath(`/host/listings/${parkingSpaceId}`)
  revalidatePath('/host/listings')
  return { success: 'Photo uploaded' }
}

export async function setCoverPhoto(photoId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: photo } = await supabase
    .from('parking_photos')
    .select('id, parking_space_id, parking_spaces(host_id)')
    .eq('id', photoId)
    .single()

  if (!photo) return { error: 'Photo not found' }

  // RLS already restricts this, but check explicitly for a clear error
  const hostId = (photo as any).parking_spaces?.host_id
  if (hostId !== user.id) return { error: 'You do not own this listing' }

  // Unset any existing cover for this listing
  await supabase
    .from('parking_photos')
    .update({ is_cover: false })
    .eq('parking_space_id', photo.parking_space_id)
    .eq('is_cover', true)

  const { error } = await supabase
    .from('parking_photos')
    .update({ is_cover: true })
    .eq('id', photoId)

  if (error) return { error: error.message }

  revalidatePath(`/host/listings/${photo.parking_space_id}`)
  return { success: 'Cover photo updated' }
}

export async function deleteParkingPhoto(photoId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: photo } = await supabase
    .from('parking_photos')
    .select('id, storage_path, parking_space_id, parking_spaces(host_id)')
    .eq('id', photoId)
    .single()

  if (!photo) return { error: 'Photo not found' }

  const hostId = (photo as any).parking_spaces?.host_id
  if (hostId !== user.id) return { error: 'You do not own this listing' }

  // Delete the file from storage first
  const { error: storageError } = await supabase.storage
    .from('parking-photos')
    .remove([photo.storage_path])

  if (storageError) return { error: storageError.message }

  // Delete the metadata row
  const { error } = await supabase
    .from('parking_photos')
    .delete()
    .eq('id', photoId)

  if (error) return { error: error.message }

  revalidatePath(`/host/listings/${photo.parking_space_id}`)
  return { success: 'Photo deleted' }
}

export async function reorderPhotos(parkingSpaceId: string, orderedIds: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: space } = await supabase
    .from('parking_spaces')
    .select('host_id')
    .eq('id', parkingSpaceId)
    .single()

  if (!space || space.host_id !== user.id) {
    return { error: 'You do not own this listing' }
  }

  // Update display_order for each photo
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await supabase
      .from('parking_photos')
      .update({ display_order: i })
      .eq('id', orderedIds[i])
      .eq('parking_space_id', parkingSpaceId)

    if (error) return { error: error.message }
  }

  revalidatePath(`/host/listings/${parkingSpaceId}`)
  return { success: 'Photo order updated' }
}