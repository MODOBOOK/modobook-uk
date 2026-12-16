// Pacing rules for email campaigns. Kept free of server imports so the
// dashboard and the dispatcher share the same numbers.

/** Most patients one campaign can reach. */
export const CAMPAIGN_RECIPIENT_LIMIT = 5000
/** Patients released for sending in each batch. */
export const CAMPAIGN_BATCH_SIZE = 500
/** Minutes between the start of one batch and the start of the next. */
export const CAMPAIGN_BATCH_INTERVAL_MINUTES = 60
// Marketing emails allowed to wait in the email queue at once, across every
// clinic. Waiting emails are discarded after a few hours and crowd out
// booking emails, so recipients wait in the campaign instead.
export const MARKETING_QUEUE_TARGET = 60
// Most emails handed to the queue in one five-minute dispatch run, across
// every campaign: 45 x 12 runs covers a full batch of 500 in the hour.
export const DISPATCH_RUN_BUDGET = 45

export function campaignAudienceSize(matching: number): number {
  return Math.min(Math.max(0, matching), CAMPAIGN_RECIPIENT_LIMIT)
}

export function campaignBatchCount(recipients: number): number {
  return Math.ceil(campaignAudienceSize(recipients) / CAMPAIGN_BATCH_SIZE)
}

export type BatchState = {
  /** Patients in the campaign audience (already capped). */
  total: number
  /** Patients already handed over for sending. */
  handed: number
  /** Patients released so far. */
  released: number
  nextBatchAt: string | null
  now: Date
}

export type BatchPlan = {
  released: number
  nextBatchAt: string | null
  /** Patients that may be handed over now, before the queue allowance. */
  room: number
}

/**
 * Releases the next batch of 500 only when the previous batch has been fully
 * handed over and 60 minutes have passed since it was released.
 */
export function planBatch(s: BatchState): BatchPlan {
  let released = Math.min(Math.max(0, s.released), s.total)
  let nextBatchAt = s.nextBatchAt
  const due = !nextBatchAt || new Date(nextBatchAt).getTime() <= s.now.getTime()
  const firstBatch = released === 0
  const previousDone = s.handed >= released
  if (released < s.total && (firstBatch || (previousDone && due))) {
    // Never fall behind what has already gone out (campaigns started before batching).
    released = Math.min(s.total, Math.max(released, s.handed) + CAMPAIGN_BATCH_SIZE)
    nextBatchAt = new Date(s.now.getTime() + CAMPAIGN_BATCH_INTERVAL_MINUTES * 60_000).toISOString()
  }
  return { released, nextBatchAt, room: Math.max(0, released - s.handed) }
}

/** How many emails this dispatch run may add to the email queue in total. */
export function queueAllowance(backlog: number, spentThisRun = 0): number {
  return Math.max(0, Math.min(DISPATCH_RUN_BUDGET - spentThisRun, MARKETING_QUEUE_TARGET - backlog - spentThisRun))
}

/** Splits a run's allowance evenly so one large campaign cannot hold up the others. */
export function shareAllowance(allowance: number, campaigns: number): number[] {
  if (campaigns <= 0) return []
  const base = Math.floor(allowance / campaigns)
  const extra = allowance - base * campaigns
  return Array.from({ length: campaigns }, (_, i) => base + (i < extra ? 1 : 0))
}

export type BatchProgress = {
  batch: number
  batches: number
  handed: number
  total: number
  /** True while the released batch still has patients waiting to go. */
  batchInProgress: boolean
}

export function batchProgress(c: {
  recipient_count?: number | null
  sent_count?: number | null
  failed_count?: number | null
  suppressed_count?: number | null
  batch_released?: number | null
}): BatchProgress {
  const total = c.recipient_count ?? 0
  const handed = Math.min(total, (c.sent_count ?? 0) + (c.failed_count ?? 0) + (c.suppressed_count ?? 0))
  const released = Math.max(c.batch_released ?? 0, handed)
  return {
    batch: Math.max(1, Math.ceil(released / CAMPAIGN_BATCH_SIZE)),
    batches: Math.max(1, Math.ceil(total / CAMPAIGN_BATCH_SIZE)),
    handed,
    total,
    batchInProgress: handed < released,
  }
}
