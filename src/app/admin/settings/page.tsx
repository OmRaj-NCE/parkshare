import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import SettingsForm from './SettingsForm'
import styles from './Settings.module.css'

export default async function AdminSettingsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: settings } = await supabase
    .from('platform_settings')
    .select('key, value')
    .order('key', { ascending: true })

  const values: Record<string, string> = {}
  for (const s of settings ?? []) {
    values[s.key] = typeof s.value === 'string' ? s.value : String(s.value)
  }

  return (
    <div>
      <h1 className={styles.title}>Platform settings</h1>
      <p className={styles.lead}>
        Configure platform-wide settings. Changes take effect immediately for new bookings.
      </p>

      <Card padded>
        <SettingsForm
          commissionPercent={values.commission_percent ?? '15'}
          holdDurationMinutes={values.hold_duration_minutes ?? '15'}
          otpExpiryMinutes={values.otp_expiry_minutes ?? '30'}
          cancellationWindowHours={values.cancellation_window_hours ?? '24'}
        />
      </Card>
    </div>
  )
}