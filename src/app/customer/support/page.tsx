import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import SupportTicketForm from './SupportTicketForm'
import styles from './Support.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  open: 'warning',
  in_progress: 'info',
  resolved: 'success',
  closed: 'neutral',
}

const PRIORITY_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger'> = {
  low: 'neutral',
  normal: 'neutral',
  high: 'warning',
  urgent: 'danger',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function CustomerSupportPage() {
  const { user } = await requireRole('customer')
  const supabase = await createClient()

  const { data: tickets } = await supabase
    .from('support_tickets')
    .select('id, subject, description, status, priority, created_at, updated_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 className={styles.title}>Support</h1>
      <p className={styles.lead}>
        Need help? Raise a ticket and our team will get back to you.
      </p>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Raise a ticket</h2>
        <SupportTicketForm />
      </Card>

      <Card padded>
        <h2 className={styles.sectionTitle}>Your tickets</h2>
        {(!tickets || tickets.length === 0) ? (
          <p className={styles.empty}>No support tickets yet.</p>
        ) : (
          <ul className={styles.list}>
            {tickets.map((t) => (
              <li key={t.id} className={styles.ticket}>
                <div className={styles.ticketHeader}>
                  <p className={styles.ticketSubject}>{t.subject}</p>
                  <div className={styles.badges}>
                    <Badge variant={PRIORITY_VARIANT[t.priority] ?? 'neutral'}>
                      {t.priority}
                    </Badge>
                    <Badge variant={STATUS_VARIANT[t.status] ?? 'neutral'}>
                      {t.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
                <p className={styles.ticketDescription}>{t.description}</p>
                <p className={styles.ticketMeta}>
                  Opened {formatDateTime(t.created_at)}
                  {t.updated_at !== t.created_at ? ` · Updated ${formatDateTime(t.updated_at)}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}