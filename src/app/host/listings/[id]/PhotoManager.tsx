'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import {
  uploadParkingPhoto,
  setCoverPhoto,
  deleteParkingPhoto,
} from '@/lib/parking/photo-actions'
import { getPublicPhotoUrl } from '@/lib/storage/url'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import styles from './PhotoManager.module.css'

type Photo = {
  id: string
  storage_path: string
  display_order: number
  is_cover: boolean
}

interface Props {
  parkingSpaceId: string
  photos: Photo[]
}

export default function PhotoManager({ parkingSpaceId, photos }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setMessage(null)
    const formData = new FormData(e.currentTarget)
    formData.set('parking_space_id', parkingSpaceId)
    setUploading(true)
    const result = await uploadParkingPhoto(formData)
    setUploading(false)
    if (result.error) {
      setError(result.error)
    } else {
      setMessage(result.success ?? null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleSetCover(id: string) {
    setError(null)
    const result = await setCoverPhoto(id)
    if (result.error) setError(result.error)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this photo?')) return
    setError(null)
    const result = await deleteParkingPhoto(id)
    if (result.error) setError(result.error)
  }

  return (
    <div>
      <form onSubmit={handleUpload} className={styles.uploadForm}>
        <input
          ref={fileInputRef}
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          className={styles.fileInput}
        />
        <Button type="submit" disabled={uploading}>
          {uploading ? 'Uploading...' : 'Upload photo'}
        </Button>
        <p className={styles.hint}>JPEG, PNG, or WebP · 5 MB max · 8 photos max</p>
      </form>

      {error && <p className={styles.error}>{error}</p>}
      {message && <p className={styles.success}>{message}</p>}

      {photos.length === 0 ? (
        <p className={styles.empty}>No photos yet. Upload your first photo.</p>
      ) : (
        <div className={styles.grid}>
          {photos.map((photo) => (
            <div key={photo.id} className={styles.photoCard}>
              <div className={styles.imageWrap}>
                <Image
                  src={getPublicPhotoUrl(photo.storage_path)}
                  alt="Parking space photo"
                  width={300}
                  height={200}
                  className={styles.image}
                />
                {photo.is_cover && (
                  <span className={styles.coverBadge}>
                    <Badge variant="success">Cover</Badge>
                  </span>
                )}
              </div>
              <div className={styles.photoActions}>
                {!photo.is_cover && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSetCover(photo.id)}
                  >
                    Set cover
                  </Button>
                )}
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(photo.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}