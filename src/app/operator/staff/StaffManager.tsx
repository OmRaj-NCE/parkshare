'use client'

import { useState } from 'react'
import { addStaff, removeStaff } from '@/lib/operator/actions'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import styles from './StaffManager.module.css'

type Staff = {
  id: string
  user_id: string
  permission_level: string
  profiles: { full_name: string | null; phone: string | null } | null
}

interface Props {
  staff: Staff[]
  isOwner: boolean
}

export default function StaffManager({ staff, isOwner }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleAdd(formData: FormData) {
    setError(null)
    setPending(true)
    const result = await addStaff(formData)
    setPending(false)
    if (result.error) setError(result.error)
  }

  async function handleRemove(id: string) {
    if (!confirm('Remove this staff member?')) return
    setError(null)
    const result = await removeStaff(id)
    if (result.error) setError(result.error)
  }

  return (
    <div>
      {staff.length === 0 ? (
        <p className={styles.empty}>No staff yet.</p>
      ) : (
        <ul className={styles.list}>
          {staff.map((s) => (
            <li key={s.id} className={styles.row}>
              <div>
                <p className={styles.name}>{s.profiles?.full_name ?? 'Unnamed'}</p>
                <p className={styles.meta}>
                  User ID: {s.user_id}
                </p>
              </div>
              <div className={styles.right}>
                <Badge variant={s.permission_level === 'manager' ? 'info' : 'neutral'}>
                  {s.permission_level}
                </Badge>
                {isOwner && (
                  <Button variant="ghost" size="sm" onClick={() => handleRemove(s.id)}>
                    Remove
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {isOwner && (
        <form action={handleAdd} className={styles.form}>
          <input
            type="text"
            name="user_id"
            placeholder="User UUID (from profiles)"
            className={styles.input}
            required
          />
          <select name="permission_level" className={styles.select} defaultValue="staff">
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
          </select>
          <Button type="submit" disabled={pending}>
            {pending ? 'Adding...' : 'Add staff'}
          </Button>
        </form>
      )}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}