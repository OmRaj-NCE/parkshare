-- ============================================================
-- ParkShare Migration 0005: Storage policies for parking-photos
-- ============================================================

-- Allow anyone to read files in the parking-photos bucket
create policy "parking_photos_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'parking-photos');

-- Allow authenticated users to upload only into a folder named after their user id
-- Path convention: parking-photos/{user_id}/{parking_space_id}/{filename}
create policy "parking_photos_host_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'parking-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow hosts to delete their own files
create policy "parking_photos_host_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'parking-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow hosts to update (replace) their own files
create policy "parking_photos_host_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'parking-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'parking-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);