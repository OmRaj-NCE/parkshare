import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import styles from './SupportTickets.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  open: 'warning',
  in_progress: 'info',
  resolved: 'success',
  closed: 'neutral',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function AdminSupportTicketsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: tickets } = await supabase
    .from('support_tickets')
    .select(`
      id, subject, description, status, priority, created_at,
      profiles!support_tickets_user_id_fkey(full_name, phone)
    `)
    .order('created_at', { ascending: false })
    .limit(100)

  return (
    <div>
      <h1 className={styles.title}>Support tickets</h1>
      <p className={styles.lead}>
        Most recent 100 customer support tickets. Ticket creation UI comes in Part 26.
      </p>

      {(!tickets || tickets.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No support tickets yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {tickets.map((t) => {
            const profile = (t as any).profiles
            return (
              <Card padded key={t.id}>
                <Link href={`/admin/support-tickets/${t.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className={styles.row}>
                    <div className={styles.info}>
                      <p className={styles.subject}>{t.subject}</p>
                      <p className={styles.meta}>
                        From: {profile?.full_name ?? 'Unknown'} ({profile?.phone ?? 'no phone'})
                      </p>
                      <p className={styles.meta}>{formatDateTime(t.created_at)}</p>
                      <p className={styles.description}>{t.description}</p>
                    </div>
                    <div className={styles.right}>
                      <Badge variant={STATUS_VARIANT[t.status] ?? 'neutral'}>
                        {t.status.replace('_', ' ')}
                      </Badge>
                      <p className={styles.meta}>{t.priority}</p>
                    </div>
                  </div>
                </Link>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}