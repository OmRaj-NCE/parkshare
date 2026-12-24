import { requireRole } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import RoleManager from './RoleManager'
import styles from './Users.module.css'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' })
}

export default async function AdminUsersPage() {
  await requireRole('admin')
  const supabase = await createClient()

  const { data: users, error } = await supabase.rpc('admin_list_users')

  if (error) {
    return (
      <div>
        <h1 className={styles.title}>Users</h1>
        <p className={styles.error}>Could not load users: {error.message}</p>
      </div>
    )
  }

  return (
    <div>
      <h1 className={styles.title}>Users</h1>
      <p className={styles.lead}>
        Manage user accounts and roles. Role changes are logged to audit logs.
      </p>

      <div className={styles.list}>
        {(users ?? []).map((u: any) => (
          <Card padded key={u.id}>
            <div className={styles.row}>
              <div className={styles.info}>
                <p className={styles.email}>{u.email}</p>
                <p className={styles.name}>
                  {u.full_name ?? 'Unnamed'} {u.phone ? `· ${u.phone}` : ''}
                </p>
                <p className={styles.meta}>
                  ID: {u.id} · Joined {formatDate(u.created_at)}
                </p>
                <div className={styles.roles}>
                  {(u.roles ?? []).length === 0 ? (
                    <span className={styles.noRoles}>No roles</span>
                  ) : (
                    (u.roles ?? []).map((r: string) => (
                      <Badge key={r} variant={r === 'admin' ? 'danger' : r === 'host' ? 'success' : r === 'operator' ? 'warning' : 'info'}>
                        {r}
                      </Badge>
                    ))
                  )}
                </div>
              </div>
              <RoleManager userId={u.id} roles={u.roles ?? []} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}