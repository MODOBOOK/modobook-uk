import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import type { EnqueueAppEmailInput } from '@/lib/email/send.server'

export interface PlatformPaymentFailure {
  profileId: string
  stripeInvoiceId: string
  amountDueCents: number
  currency: string
  hostedInvoiceUrl: string | null
  attemptCount: number
  failureReason: string
}

type SendEmail = (input: EnqueueAppEmailInput) => Promise<{ ok: boolean; skipped?: string; error?: string }>

/** Trusted webhook-only caller; recipients come from protected platform roles. */
export async function notifyPlatformPaymentFailure(
  db: SupabaseClient<Database>,
  input: PlatformPaymentFailure,
  send?: SendEmail,
) {
  const { data: admins, error } = await db.from('user_roles').select('user_id').eq('role', 'admin')
  if (error) throw error
  const { data: profile, error: profileError } = await db.from('profiles')
    .select('clinic_name, full_name, email, phone').eq('id', input.profileId).maybeSingle()
  if (profileError) throw profileError
  const enqueue = send ?? (await import('@/lib/email/send.server')).tryEnqueueAppEmail
  const amountFormatted = new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: input.currency.toUpperCase(),
  }).format(input.amountDueCents / 100)
  const seenEmails = new Set<string>()
  const outcomes: Array<{ ok: boolean; skipped?: string; error?: string }> = []
  for (const userId of new Set((admins ?? []).map(admin => admin.user_id))) {
    try {
      const { data, error: userError } = await db.auth.admin.getUserById(userId)
      if (userError) throw userError
      const email = data.user?.email?.trim().toLowerCase()
      if (!email || seenEmails.has(email)) continue
      seenEmails.add(email)
      outcomes.push(await enqueue({
        templateName: 'platform-payment-failed-admin',
        recipientEmail: email,
        messageId: `platform-payment-failed-admin-${input.stripeInvoiceId}-${input.attemptCount}-${userId}`,
        resolveProfileReplyTo: false,
        templateData: {
          clinicName: profile?.clinic_name || 'Unknown clinic',
          practitionerName: profile?.full_name || 'Not provided',
          practitionerEmail: profile?.email || 'Not provided',
          practitionerPhone: profile?.phone || 'Not provided',
          amountFormatted,
          attemptCount: input.attemptCount,
          failureReason: input.failureReason,
          stripeInvoiceId: input.stripeInvoiceId,
          hostedInvoiceUrl: input.hostedInvoiceUrl,
        },
      }))
    } catch (e) {
      console.error('[platform-payment-alert] admin notification failed', userId, e)
      outcomes.push({ ok: false, error: e instanceof Error ? e.message : String(e) })
    }
  }
  return outcomes
}