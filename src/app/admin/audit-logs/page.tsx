import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import styles from './AuditLogs.module.css'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default async function AdminAuditLogsPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: logs } = await supabase
    .from('audit_logs')
    .select('id, action, target_type, target_id, metadata, created_at, actor_id')
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div>
      <h1 className={styles.title}>Audit logs</h1>
      <p className={styles.lead}>
        Most recent 200 admin actions.
      </p>

      {(!logs || logs.length === 0) ? (
        <Card padded>
          <p className={styles.empty}>No audit logs yet.</p>
        </Card>
      ) : (
        <div className={styles.list}>
          {logs.map((log) => (
            <Card padded key={log.id}>
              <div className={styles.row}>
                <div>
                  <p className={styles.action}>{log.action}</p>
                  <p className={styles.meta}>
                    Target: {log.target_type ?? '—'} {log.target_id ? `(${log.target_id})` : ''}
                  </p>
                  {log.metadata && Object.keys(log.metadata as object).length > 0 && (
                    <p className={styles.meta}>
                      {Object.entries(log.metadata as Record<string, unknown>)
                        .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`)
                        .join(' · ')}
                    </p>
                  )}
                </div>
                <div className={styles.right}>
                  <p className={styles.meta}>{formatDateTime(log.created_at)}</p>
                  {log.actor_id && (
                    <p className={styles.meta}>Actor: {log.actor_id.slice(0, 8)}…</p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}