'use client'

import { useState } from 'react'
import {
  addAvailabilityRule,
  deleteAvailabilityRule,
  addAvailabilityBlock,
  deleteAvailabilityBlock,
} from '@/lib/parking/availability-actions'
import Button from '@/components/ui/Button'
import styles from './AvailabilityManager.module.css'

type Rule = {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
}

type Block = {
  id: string
  start_at: string
  end_at: string
  reason: string | null
}

interface Props {
  parkingSpaceId: string
  rules: Rule[]
  blocks: Block[]
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime(t: string) {
  return t.slice(0, 5) // "08:00:00" -> "08:00"
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function AvailabilityManager({ parkingSpaceId, rules, blocks }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleAddRule(formData: FormData) {
    setError(null)
    setMessage(null)
    formData.set('parking_space_id', parkingSpaceId)
    const result = await addAvailabilityRule(formData)
    if (result.error) setError(result.error)
    else setMessage(result.success ?? null)
  }

  async function handleDeleteRule(id: string) {
    setError(null)
    const result = await deleteAvailabilityRule(id)
    if (result.error) setError(result.error)
  }

  async function handleAddBlock(formData: FormData) {
    setError(null)
    setMessage(null)
    formData.set('parking_space_id', parkingSpaceId)
    const result = await addAvailabilityBlock(formData)
    if (result.error) setError(result.error)
    else setMessage(result.success ?? null)
  }

  async function handleDeleteBlock(id: string) {
    setError(null)
    const result = await deleteAvailabilityBlock(id)
    if (result.error) setError(result.error)
  }

  return (
    <div>
      {error && <p className={styles.error}>{error}</p>}
      {message && <p className={styles.success}>{message}</p>}

      <h3 className={styles.subheading}>Weekly availability</h3>
      <p className={styles.hint}>
        Define the recurring hours when your space is available each week.
      </p>

      {rules.length === 0 ? (
        <p className={styles.empty}>No weekly rules yet.</p>
      ) : (
        <ul className={styles.list}>
          {rules.map((rule) => (
            <li key={rule.id} className={styles.listItem}>
              <span>
                {DAYS[rule.day_of_week]} · {formatTime(rule.start_time)}–{formatTime(rule.end_time)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteRule(rule.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form action={handleAddRule} className={styles.form}>
        <label className={styles.field}>
          <span className={styles.label}>Day</span>
          <select name="day_of_week" className={styles.select} required>
            {DAYS.map((day, i) => (
              <option key={day} value={i}>{day}</option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Start</span>
          <input type="time" name="start_time" className={styles.input} required />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>End</span>
          <input type="time" name="end_time" className={styles.input} required />
        </label>
        <Button type="submit" size="sm">Add rule</Button>
      </form>

      <h3 className={styles.subheading}>Blocked periods</h3>
      <p className={styles.hint}>
        Block specific date ranges when your space is unavailable.
      </p>

      {blocks.length === 0 ? (
        <p className={styles.empty}>No blocked periods.</p>
      ) : (
        <ul className={styles.list}>
          {blocks.map((block) => (
            <li key={block.id} className={styles.listItem}>
              <span>
                {formatDateTime(block.start_at)} → {formatDateTime(block.end_at)}
                {block.reason ? ` · ${block.reason}` : ''}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteBlock(block.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form action={handleAddBlock} className={styles.form}>
        <label className={styles.field}>
          <span className={styles.label}>Start</span>
          <input type="datetime-local" name="start_at" className={styles.input} required />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>End</span>
          <input type="datetime-local" name="end_at" className={styles.input} required />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Reason (optional)</span>
          <input type="text" name="reason" className={styles.input} placeholder="Away on travel" />
        </label>
        <Button type="submit" size="sm">Add block</Button>
      </form>
    </div>
  )
}