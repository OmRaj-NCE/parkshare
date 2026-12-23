import { requireRole } from '@/lib/auth/session'
import Container from '@/components/ui/Container'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'

export default async function AdminDashboardPage() {
  const { user, roles } = await requireRole('admin')

  return (
    <Container>
      <div style={{ padding: 'var(--space-8) 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--text-3xl)' }}>Admin Dashboard</h1>
          <Badge variant="danger">admin</Badge>
        </div>
        <Card padded>
          <p>Welcome, admin {user.email}</p>
          <p style={{ marginTop: 'var(--space-2)', color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
            Roles: {roles.join(', ')}. Full admin dashboard comes in Part 25.
          </p>
        </Card>
      </div>
    </Container>
  )
}