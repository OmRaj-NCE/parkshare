import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import TicketUpdateForm from './TicketUpdateForm'
import styles from './TicketDetail.module.css'

const STATUS_VARIANT: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  open: 'warning',
  in_progress: 'info',
  resolved: 'success',
  closed: 'neutral',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function AdminSupportTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole('admin')
  const { id } = await params
  const supabase = await createClient()

  const { data: ticket } = await supabase
    .from('support_tickets')
    .select(`
      id, subject, description, status, priority, assigned_to,
      created_at, updated_at,
      profiles!support_tickets_user_id_fkey(full_name, phone)
    `)
    .eq('id', id)
    .single()

  if (!ticket) notFound()

  const profile = (ticket as any).profiles

  return (
    <div>
      <Link href="/admin/support-tickets" className={styles.back}>← Back to tickets</Link>
      <div className={styles.header}>
        <h1 className={styles.title}>{ticket.subject}</h1>
        <Badge variant={STATUS_VARIANT[ticket.status] ?? 'neutral'}>
          {ticket.status.replace('_', ' ')}
        </Badge>
      </div>

      <Card padded className={styles.section}>
        <p className={styles.meta}>
          From: {profile?.full_name ?? 'Unknown'} ({profile?.phone ?? 'no phone'})
        </p>
        <p className={styles.meta}>
          Opened {formatDateTime(ticket.created_at)}
          {ticket.updated_at !== ticket.created_at ? ` · Updated ${formatDateTime(ticket.updated_at)}` : ''}
        </p>
      </Card>

      <Card padded className={styles.section}>
        <h2 className={styles.sectionTitle}>Description</h2>
        <p className={styles.description}>{ticket.description}</p>
      </Card>

      <Card padded>
        <h2 className={styles.sectionTitle}>Update ticket</h2>
        <TicketUpdateForm
          ticketId={ticket.id}
          status={ticket.status}
          priority={ticket.priority}
          assignedTo={ticket.assigned_to ?? ''}
        />
      </Card>
    </div>
  )
}