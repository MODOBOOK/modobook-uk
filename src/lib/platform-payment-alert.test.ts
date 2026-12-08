import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import type { EnqueueAppEmailInput } from './email/send.server'
import { notifyPlatformPaymentFailure, type PlatformPaymentFailure } from './platform-payment-alert.server'

const failure: PlatformPaymentFailure = {
  profileId: 'clinic-1', stripeInvoiceId: 'in_failed', amountDueCents: 3999,
  currency: 'gbp', hostedInvoiceUrl: 'https://invoice.stripe.com/example',
  attemptCount: 1, failureReason: 'Card declined',
}

function fixture() {
  const roles = [{ user_id: 'ryan', role: 'admin' }, { user_id: 'jen', role: 'admin' },
    { user_id: 'staff', role: 'practitioner' }]
  const emails: Record<string, string> = { ryan: 'ryan@example.com', jen: 'jen@example.com', staff: 'staff@example.com' }
  const sent: EnqueueAppEmailInput[] = []
  const lookups: string[] = []
  const db = {
    from(table: string) {
      return { select() { return {
        eq(column: string, value: string) {
          if (table === 'user_roles') {
            assert.equal(column, 'role')
            assert.equal(value, 'admin')
            return Promise.resolve({ data: roles.filter(role => role.role === value), error: null })
          }
          assert.equal(table, 'profiles')
          assert.equal(column, 'id')
          assert.equal(value, failure.profileId)
          return { maybeSingle: async () => ({ data: {
            clinic_name: 'Example Clinic', full_name: 'Sam', email: 'clinic@example.com', phone: '07123456789',
          }, error: null }) }
        },
      } } }
    },
    auth: { admin: { async getUserById(id: string) {
      lookups.push(id)
      return { data: { user: { email: emails[id] } }, error: null }
    } } },
  } as unknown as SupabaseClient<Database>
  const send = async (input: EnqueueAppEmailInput) => { sent.push(input); return { ok: true } }
  return { db, sent, send, roles, emails, lookups }
}

test('emails all platform admins, not clinic staff, with clinic and invoice details', async () => {
  const f = fixture()
  await notifyPlatformPaymentFailure(f.db, failure, f.send)
  assert.deepEqual(f.sent.map(email => email.recipientEmail), ['ryan@example.com', 'jen@example.com'])
  assert.deepEqual(f.lookups, ['ryan', 'jen'])
  assert.equal(f.sent[0]?.templateData?.['amountFormatted'], '£39.99')
  assert.equal(f.sent[0]?.templateData?.['clinicName'], 'Example Clinic')
  assert.equal(f.sent[0]?.templateData?.['failureReason'], 'Card declined')
  assert.equal(f.sent[0]?.templateData?.['hostedInvoiceUrl'], failure.hostedInvoiceUrl)
})

test('includes newly added admins on the next event and excludes removed admins', async () => {
  const f = fixture()
  f.roles.splice(0, 1)
  f.roles.push({ user_id: 'new-admin', role: 'admin' })
  f.emails['new-admin'] = 'new@example.com'
  await notifyPlatformPaymentFailure(f.db, failure, f.send)
  assert.deepEqual(f.sent.map(email => email.recipientEmail), ['jen@example.com', 'new@example.com'])
})

test('replayed events reuse per-admin message IDs while new attempts and invoices differ', async () => {
  const f = fixture()
  await notifyPlatformPaymentFailure(f.db, failure, f.send)
  await notifyPlatformPaymentFailure(f.db, failure, f.send)
  await notifyPlatformPaymentFailure(f.db, { ...failure, attemptCount: 2 }, f.send)
  await notifyPlatformPaymentFailure(f.db, { ...failure, stripeInvoiceId: 'in_other' }, f.send)
  assert.equal(f.sent[0]?.messageId, f.sent[2]?.messageId)
  assert.notEqual(f.sent[0]?.messageId, f.sent[1]?.messageId)
  assert.notEqual(f.sent[0]?.messageId, f.sent[4]?.messageId)
  assert.notEqual(f.sent[0]?.messageId, f.sent[6]?.messageId)
})

test('one recipient failure does not prevent the other admins being notified', async () => {
  const f = fixture()
  const results = await notifyPlatformPaymentFailure(f.db, failure, async input => {
    f.sent.push(input)
    return input.recipientEmail === 'ryan@example.com' ? { ok: false, error: 'Failed' } : { ok: true }
  })
  assert.equal(f.sent.length, 2)
  assert.deepEqual(results.map(result => result.ok), [false, true])
})

test('skips missing emails and duplicate admin addresses', async () => {
  const f = fixture()
  f.emails['jen'] = ' RYAN@example.com '
  f.roles.push({ user_id: 'missing', role: 'admin' })
  await notifyPlatformPaymentFailure(f.db, failure, f.send)
  assert.equal(f.sent.length, 1)
})

test('no platform admins means no emails', async () => {
  const f = fixture()
  f.roles.splice(0)
  await notifyPlatformPaymentFailure(f.db, failure, f.send)
  assert.equal(f.sent.length, 0)
})