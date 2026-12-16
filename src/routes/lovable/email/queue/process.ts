import { sendLovableEmail } from '@lovable.dev/email-js'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'

const MAX_RETRIES = 5
const DEFAULT_BATCH_SIZE = 10
const DEFAULT_SEND_DELAY_MS = 200
const DEFAULT_AUTH_TTL_MINUTES = 15
const DEFAULT_TRANSACTIONAL_TTL_MINUTES = 60
// Bulk marketing emails sent per hour across the whole workspace, unless
// email_send_state.marketing_hourly_cap says otherwise. It must stay below the
// workspace's hourly app-email limit so booking emails always have room.
const MARKETING_HOURLY_CAP = 60

// Check if an error is a rate-limit (429) response.
// Uses EmailAPIError.status when available (email-js >=0.x with structured errors),
// falls back to parsing the error message for older versions.
function isRateLimited(error: unknown): boolean {
  if (error && typeof error === 'object' && 'status' in error) {
    return (error as { status: number }).status === 429
  }
  return error instanceof Error && error.message.includes('429')
}

// Check if an error is a forbidden (403) response. Retrying won't help.
// Move straight to DLQ.
function isForbidden(error: unknown): boolean {
  if (error && typeof error === 'object' && 'status' in error) {
    return (error as { status: number }).status === 403
  }
  return error instanceof Error && error.message.includes('403')
}

// Permanent per-message failures (bad recipient address etc). Retrying only
// burns the workspace rate limit and starves booking emails.
function isPermanentMessageError(error: unknown): boolean {
  const status =
    error && typeof error === 'object' && 'status' in error
      ? (error as { status: number }).status
      : null
  if (status === 400 || status === 422) return true
  return error instanceof Error && /invalid_email|Invalid 'to' email/i.test(error.message)
}

// Bulk/marketing sends must never block booking, form or reminder emails.
function isBulkMarketing(payload: Record<string, any>): boolean {
  const label = String(payload?.label ?? '').toLowerCase()
  const purpose = String(payload?.purpose ?? '').toLowerCase()
  return (
    purpose === 'marketing' ||
    label.includes('marketing') ||
    label.includes('broadcast') ||
    label.includes('campaign') ||
    label.includes('newsletter')
  )
}

// Extract Retry-After seconds from a structured EmailAPIError, or default to 60s.
function getRetryAfterSeconds(error: unknown): number {
  if (error && typeof error === 'object' && 'retryAfterSeconds' in error) {
    return (error as { retryAfterSeconds: number | null }).retryAfterSeconds ?? 60
  }
  return 60
}

async function moveToDlq(
  supabase: SupabaseClient<any, any>,
  queue: string,
  msg: { msg_id: number; message: Record<string, unknown> },
  reason: string
): Promise<void> {
  const payload = msg.message
  await supabase.from('email_send_log').insert({
    message_id: payload.message_id,
    template_name: (payload.label || queue) as string,
    recipient_email: payload.to,
    status: 'dlq',
    error_message: reason,
  })
  const { error } = await supabase.rpc('move_to_dlq', {
    source_queue: queue,
    dlq_name: `${queue}_dlq`,
    message_id: msg.msg_id,
    payload,
  })
  if (error) {
    console.error('Failed to move message to DLQ', { queue, msg_id: msg.msg_id, reason, error })
  }
}

export const Route = createFileRoute("/lovable/email/queue/process")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.LOVABLE_API_KEY
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!apiKey || !supabaseUrl || !supabaseServiceKey) {
          console.error('Missing required environment variables')
          return Response.json(
            { error: 'Server configuration error' },
            { status: 500 }
          )
        }

        // Verify the caller is authorized with the service role key.
        // In the TanStack stack, the pg_cron job sends the service role key as a Bearer token.
        const authHeader = request.headers.get('Authorization')
        if (!authHeader?.startsWith('Bearer ')) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const token = authHeader.slice('Bearer '.length).trim()
        if (token !== supabaseServiceKey) {
          return Response.json({ error: 'Forbidden' }, { status: 403 })
        }

        const supabase: SupabaseClient<any, any> = createClient(supabaseUrl, supabaseServiceKey)

        // 1. Check rate-limit cooldown and read queue config
        const { data: state } = await supabase
          .from('email_send_state')
          .select('retry_after_until, batch_size, send_delay_ms, auth_email_ttl_minutes, transactional_email_ttl_minutes, marketing_hourly_cap')
          .single()

        // During a rate-limit cooldown we still push a trickle of critical
        // (booking/form/reminder) emails through; only bulk marketing waits.
        const inCooldown = Boolean(
          state?.retry_after_until && new Date(state.retry_after_until) > new Date()
        )

        const batchSize = state?.batch_size ?? DEFAULT_BATCH_SIZE
        const sendDelayMs = state?.send_delay_ms ?? DEFAULT_SEND_DELAY_MS
        const ttlMinutes: Record<string, number> = {
          auth_emails: state?.auth_email_ttl_minutes ?? DEFAULT_AUTH_TTL_MINUTES,
          transactional_emails: state?.transactional_email_ttl_minutes ?? DEFAULT_TRANSACTIONAL_TTL_MINUTES,
        }

        // Hourly cap on bulk marketing sends so a large campaign can't consume
        // the workspace's daily allowance in one burst and block booking,
        // form and reminder emails for every other clinic.
        const hourStart = new Date(Date.now() - (Date.now() % 3_600_000)).toISOString()
        const { count: marketingSentThisHour, error: marketingCountError } = await supabase
          .from('email_send_log')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'sent')
          .gte('created_at', hourStart)
          .or(
            'template_name.ilike.%marketing%,template_name.ilike.%broadcast%,template_name.ilike.%campaign%,template_name.ilike.%newsletter%'
          )
        if (marketingCountError) {
          console.error('Failed to count marketing sends this hour', { error: marketingCountError })
        }
        const marketingHourlyCap = state?.marketing_hourly_cap ?? MARKETING_HOURLY_CAP
        const bulkBudget = Math.max(0, marketingHourlyCap - (marketingSentThisHour ?? 0))

        let totalProcessed = 0

        // 2. Process auth_emails first (priority), then transactional_emails
        for (const queue of ['auth_emails', 'transactional_emails']) {
          // Read a wider slice so critical emails can be pulled out from behind
          // a large marketing backlog, then work the critical ones first.
          const readSize = queue === 'transactional_emails' ? batchSize * 10 : batchSize
          const { data: rawMessages, error: readError } = await supabase.rpc('read_email_batch', {
            queue_name: queue,
            batch_size: readSize,
            vt: 30,
          })

          if (readError) {
            console.error('Failed to read email batch', { queue, error: readError })
            continue
          }

          if (!rawMessages?.length) continue

          const critical = rawMessages.filter((m: any) => !isBulkMarketing(m?.message ?? {}))
          const bulk = rawMessages.filter((m: any) => isBulkMarketing(m?.message ?? {}))

          // Cooldown: critical only, and only a small trickle.
          // Normal: critical first, marketing gets whatever hourly bulk
          // budget remains, then capacity left in the batch.
          const candidates = inCooldown
            ? critical.slice(0, 3)
            : [...critical, ...bulk.slice(0, bulkBudget)].slice(0, batchSize)

          if (!candidates.length) continue

          // Proactive pacing: claim slots from the workspace-wide per-minute
          // budget before sending. Staying under the provider's limit is far
          // cheaper than recovering from a 429 storm.
          const { data: grantedRaw, error: slotError } = await supabase.rpc('claim_email_slots', {
            p_requested: candidates.length,
          })
          if (slotError) {
            console.error('Failed to claim email send slots', { queue, error: slotError })
            continue
          }
          const granted = typeof grantedRaw === 'number' ? grantedRaw : 0
          if (granted <= 0) {
            console.warn('Email rate budget exhausted for this minute', { queue })
            continue
          }

          const messages = candidates.slice(0, granted)

          if (!messages.length) continue

          // Retry budget is based on real send failures, not pgmq read_ct.
          const messageIds = Array.from(
            new Set(
              messages
                .map((msg: any) =>
                  msg?.message?.message_id && typeof msg.message.message_id === 'string'
                    ? msg.message.message_id
                    : null
                )
                .filter((id: string | null): id is string => Boolean(id))
            )
          )
          const failedAttemptsByMessageId = new Map<string, number>()
          if (messageIds.length > 0) {
            const { data: failedRows, error: failedRowsError } = await supabase
              .from('email_send_log')
              .select('message_id')
              .in('message_id', messageIds)
              .eq('status', 'failed')

            if (failedRowsError) {
              console.error('Failed to load failed-attempt counters', {
                queue,
                error: failedRowsError,
              })
            } else {
              for (const row of failedRows ?? []) {
                const messageId = row?.message_id
                if (typeof messageId !== 'string' || !messageId) continue
                failedAttemptsByMessageId.set(
                  messageId,
                  (failedAttemptsByMessageId.get(messageId) ?? 0) + 1
                )
              }
            }
          }

          for (let i = 0; i < messages.length; i++) {
            const msg = messages[i]
            const payload = msg.message
            const failedAttempts =
              payload?.message_id && typeof payload.message_id === 'string'
                ? (failedAttemptsByMessageId.get(payload.message_id) ?? 0)
                : msg.read_ct ?? 0

            // Drop expired messages (TTL exceeded).
            // Prefer payload.queued_at when present; fall back to PGMQ's enqueued_at
            // which is always set by the queue.
            const queuedAt = payload.queued_at ?? msg.enqueued_at
            if (queuedAt) {
              const ageMs = Date.now() - new Date(queuedAt).getTime()
              const maxAgeMs = ttlMinutes[queue] * 60 * 1000
              if (ageMs > maxAgeMs) {
                console.warn('Email expired (TTL exceeded)', {
                  queue,
                  msg_id: msg.msg_id,
                  queued_at: queuedAt,
                  ttl_minutes: ttlMinutes[queue],
                })
                await moveToDlq(supabase, queue, msg, `TTL exceeded (${ttlMinutes[queue]} minutes)`)
                continue
              }
            }

            // Move to DLQ if max failed send attempts reached.
            if (failedAttempts >= MAX_RETRIES) {
              await moveToDlq(supabase, queue, msg, `Max retries (${MAX_RETRIES}) exceeded (attempted ${failedAttempts} times)`)
              continue
            }

            // Guard: skip if another worker already sent this message (VT expired race)
            if (payload.message_id) {
              const { data: alreadySent } = await supabase
                .from('email_send_log')
                .select('id')
                .eq('message_id', payload.message_id)
                .eq('status', 'sent')
                .maybeSingle()

              if (alreadySent) {
                console.warn('Skipping duplicate send (already sent)', {
                  queue,
                  msg_id: msg.msg_id,
                  message_id: payload.message_id,
                })
                const { error: dupDelError } = await supabase.rpc('delete_email', {
                  queue_name: queue,
                  message_id: msg.msg_id,
                })
                if (dupDelError) {
                  console.error('Failed to delete duplicate message from queue', { queue, msg_id: msg.msg_id, error: dupDelError })
                }
                continue
              }
            }

            try {
              await sendLovableEmail(
                {
                  run_id: payload.run_id,
                  to: payload.to,
                  from: payload.from,
                  sender_domain: payload.sender_domain,
                  subject: payload.subject,
                  html: payload.html,
                  text: payload.text,
                  purpose: payload.purpose,
                  label: payload.label,
                  // Use a fresh idempotency key on every retry: the email provider
                  // permanently rejects a key that has already failed (409 run_failed).
                  idempotency_key: failedAttempts > 0
                    ? `${payload.idempotency_key}-a${failedAttempts}`
                    : payload.idempotency_key,
                  unsubscribe_token: payload.unsubscribe_token,
                  message_id: payload.message_id,
                  ...(payload.reply_to ? { reply_to: payload.reply_to } : {}),
                },
                { apiKey, sendUrl: process.env.LOVABLE_SEND_URL }
              )

              // Log success
              await supabase.from('email_send_log').insert({
                message_id: payload.message_id,
                template_name: payload.label || queue,
                recipient_email: payload.to,
                status: 'sent',
              })

              // Delete from queue
              const { error: delError } = await supabase.rpc('delete_email', {
                queue_name: queue,
                message_id: msg.msg_id,
              })
              if (delError) {
                console.error('Failed to delete sent message from queue', { queue, msg_id: msg.msg_id, error: delError })
              }
              totalProcessed++
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : String(error)
              console.error('Email send failed', {
                queue,
                msg_id: msg.msg_id,
                read_ct: msg.read_ct,
                failed_attempts: failedAttempts,
                error: errorMsg,
              })

              if (isRateLimited(error)) {
                // Rate limiting is a provider-side pause, not a fault of this
                // message — it must NOT consume the message's retry budget,
                // otherwise busy periods dead-letter booking emails.
                // Honour the provider's Retry-After instead of retrying every
                // ~30s: hammering the same message keeps the workspace limit
                // saturated and starves booking emails behind it.
                const retryAfterSecs = Math.min(Math.max(getRetryAfterSeconds(error), 60), 300)
                await supabase
                  .from('email_send_state')
                  .update({
                    retry_after_until: new Date(
                      Date.now() + retryAfterSecs * 1000
                    ).toISOString(),
                    updated_at: new Date().toISOString(),
                  })
                  .eq('id', 1)

                // Stop processing — remaining messages stay in queue (VT expires, retried next cycle)
                return Response.json({ processed: totalProcessed, stopped: 'rate_limited' })
              }

              // Bad recipient address: permanent for this message. Drop it now
              // instead of retrying five times and burning the rate limit.
              if (isPermanentMessageError(error)) {
                await moveToDlq(supabase, queue, msg, errorMsg.slice(0, 1000))
                continue
              }

              // 403s are permanent configuration or authorization failures for this
              // message, so move straight to DLQ and stop processing the rest of the batch.
              if (isForbidden(error)) {
                await moveToDlq(supabase, queue, msg, errorMsg.slice(0, 1000))
                return Response.json({ processed: totalProcessed, stopped: 'forbidden' })
              }

              // Log non-429 failures to track real retry attempts.
              await supabase.from('email_send_log').insert({
                message_id: payload.message_id,
                template_name: payload.label || queue,
                recipient_email: payload.to,
                status: 'failed',
                error_message: errorMsg.slice(0, 1000),
              })
              if (payload?.message_id && typeof payload.message_id === 'string') {
                failedAttemptsByMessageId.set(payload.message_id, failedAttempts + 1)
              }

              // Non-429 errors: message stays invisible until VT expires, then retried
            }

            // Small delay between sends to smooth bursts
            if (i < messages.length - 1) {
              await new Promise((r) => setTimeout(r, sendDelayMs))
            }
          }
        }

        return Response.json({ processed: totalProcessed })
      },
    },
  },
})
