'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { adminSetRole } from '@/lib/admin/actions'
import Button from '@/components/ui/Button'
import styles from './RoleManager.module.css'

const ROLES = ['host', 'operator', 'admin'] as const

interface Props {
  userId: string
  roles: string[]
}

export default function RoleManager({ userId, roles }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function toggle(role: 'host' | 'operator' | 'admin', hasRole: boolean) {
    setError(null)
    setPending(true)
    const result = await adminSetRole(userId, role, !hasRole)
    setPending(false)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.buttons}>
        {ROLES.map((role) => {
          const has = roles.includes(role)
          return (
            <Button
              key={role}
              variant={has ? 'danger' : 'secondary'}
              size="sm"
              disabled={pending}
              onClick={() => toggle(role, has)}
            >
              {has ? `Revoke ${role}` : `Grant ${role}`}
            </Button>
          )
        })}
      </div>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}