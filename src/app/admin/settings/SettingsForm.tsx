'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updatePlatformSetting } from '@/lib/admin/settings-actions'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import styles from './SettingsForm.module.css'

interface Props {
  commissionPercent: string
  holdDurationMinutes: string
  otpExpiryMinutes: string
  cancellationWindowHours: string
}

export default function SettingsForm({
  commissionPercent,
  holdDurationMinutes,
  otpExpiryMinutes,
  cancellationWindowHours,
}: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setMessage(null)
    setPending(true)

    const keys = ['commission_percent', 'hold_duration_minutes', 'otp_expiry_minutes', 'cancellation_window_hours']
    for (const key of keys) {
      const value = formData.get(key) as string
      const result = await updatePlatformSetting(key, value)
      if (result.error) {
        setError(`${key}: ${result.error}`)
        setPending(false)
        return
      }
    }

    setPending(false)
    setMessage('Settings updated')
    router.refresh()
  }

  return (
    <form action={handleSubmit} className={styles.form}>
      <Input
        label="Commission percent"
        name="commission_percent"
        type="number"
        min="0"
        max="50"
        step="0.1"
        defaultValue={commissionPercent}
        required
      />
      <Input
        label="Hold duration (minutes)"
        name="hold_duration_minutes"
        type="number"
        min="5"
        max="60"
        defaultValue={holdDurationMinutes}
        required
      />
      <Input
        label="OTP expiry (minutes)"
        name="otp_expiry_minutes"
        type="number"
        min="5"
        max="120"
        defaultValue={otpExpiryMinutes}
        required
      />
      <Input
        label="Cancellation window (hours)"
        name="cancellation_window_hours"
        type="number"
        min="1"
        max="168"
        defaultValue={cancellationWindowHours}
        required
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving...' : 'Save settings'}
      </Button>
      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}
    </form>
  )
}