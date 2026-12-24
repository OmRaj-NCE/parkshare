'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * Checks the rate limit for a key. Returns { allowed: true } or
 * { allowed: false, retryAfterSeconds }.
 *
 * Keys should be scoped by user id and action, e.g.:
 *   booking_create:{userId}
 *   otp_verify:{userId}:{bookingId}
 *   support_ticket:{userId}
 */
export async function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSeconds?: number; error?: string }> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('check_rate_limit', {
    p_key: key,
    p_max_attempts: maxAttempts,
    p_window_seconds: windowSeconds,
  })

  if (error) {
    // Fail open — if the rate limiter fails, allow the action.
    // This is a deliberate choice: a broken rate limiter should not
    // block legitimate users. Log it for monitoring.
    console.error('Rate limit check failed:', error.message)
    return { allowed: true }
  }

  const result = data as { allowed: boolean; retry_after_seconds?: number }

  if (!result.allowed) {
    // Fire-and-forget audit log. We do not await — a logging failure
    // must never block or delay the rate-limit response to the caller.
    void supabase
      .rpc('log_audit', {
        p_action: 'rate_limit_exceeded',
        p_target_type: 'rate_limit',
        p_target_id: null,
        p_metadata: {
          key,
          max_attempts: maxAttempts,
          window_seconds: windowSeconds,
        },
      })
      .then(
        () => {},
        () => {}
      )
  }

  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retry_after_seconds,
  }
}

/**
 * Builds a rate limit key scoped to the current user.
 * Falls back to 'anon' if no user is found.
 */
export async function userRateLimitKey(action: string, scope?: string): Promise<string> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const uid = user?.id ?? 'anon'
  return scope ? `${action}:${uid}:${scope}` : `${action}:${uid}`
}