'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { markNotificationRead, markAllNotificationsRead } from '@/lib/notifications/actions'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import styles from './NotificationList.module.css'

type Notification = {
  id: string
  type: string
  title: string
  body: string | null
  data: Record<string, unknown> | null
  read_at: string | null
  created_at: string
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function NotificationList({ notifications }: { notifications: Notification[] }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)

  const unread = notifications.filter((n) => !n.read_at).length

  async function handleMarkRead(id: string) {
    setError(null)
    setPending(id)
    const result = await markNotificationRead(id)
    setPending(null)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  async function handleMarkAllRead() {
    setError(null)
    setPending('all')
    const result = await markAllNotificationsRead()
    setPending(null)
    if (result.error) setError(result.error)
    else router.refresh()
  }

  if (notifications.length === 0) {
    return <p className={styles.empty}>No notifications yet.</p>
  }

  return (
    <div>
      <div className={styles.header}>
        <p className={styles.summary}>
          {unread > 0 ? `${unread} unread` : 'All caught up'}
        </p>
        {unread > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={pending === 'all'}
          >
            {pending === 'all' ? 'Marking...' : 'Mark all as read'}
          </Button>
        )}
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <ul className={styles.list}>
        {notifications.map((n) => (
          <li key={n.id} className={n.read_at ? styles.item : styles.itemUnread}>
            <div className={styles.content}>
              <div className={styles.titleRow}>
                <p className={styles.title}>{n.title}</p>
                {!n.read_at && <Badge variant="info">new</Badge>}
              </div>
              {n.body && <p className={styles.body}>{n.body}</p>}
              <p className={styles.time}>{formatDateTime(n.created_at)}</p>
            </div>
            {!n.read_at && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleMarkRead(n.id)}
                disabled={pending === n.id}
              >
                {pending === n.id ? 'Marking...' : 'Mark read'}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}