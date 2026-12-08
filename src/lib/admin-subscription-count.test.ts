import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import { countPaidActiveSubscriptions } from './admin-subscription-count.server'

function fixture(rows: Record<string, unknown>[], error: Error | null = null) {
  let selected = rows
  const query = {
    select(column: string, options: unknown) {
      assert.equal(column, 'profile_id')
      assert.deepEqual(options, { count: 'exact', head: true })
      return query
    },
    eq(column: string, value: unknown) {
      selected = selected.filter(row => row[column] === value)
      return query
    },
    not(column: string, operator: string, value: unknown) {
      assert.equal(operator, 'is')
      selected = selected.filter(row => row[column] !== value)
      return query
    },
    then(resolve: (result: unknown) => unknown) {
      return Promise.resolve({ count: selected.length, error }).then(resolve)
    },
  }
  return { from(table: string) {
    assert.equal(table, 'practitioner_subscriptions')
    return query
  } } as unknown as SupabaseClient<Database>
}

const paid = { status: 'active', comped: false, stripe_subscription_id: 'sub_paid' }

test('counts active paid subscriptions, not unsuspended accounts', async () => {
  assert.equal(await countPaidActiveSubscriptions(fixture([paid, { ...paid, active: false }])), 2)
})

test('excludes free trials, failed payments and canceled subscriptions', async () => {
  assert.equal(await countPaidActiveSubscriptions(fixture([
    paid, ...['trialing', 'past_due', 'canceled', 'unpaid', 'incomplete'].map(status => ({ ...paid, status })),
  ])), 1)
})

test('excludes complimentary and non-Stripe subscriptions', async () => {
  assert.equal(await countPaidActiveSubscriptions(fixture([
    paid, { ...paid, comped: true }, { ...paid, stripe_subscription_id: null },
  ])), 1)
})

test('exact count is not capped at 1000 subscriptions', async () => {
  assert.equal(await countPaidActiveSubscriptions(fixture(Array.from({ length: 1031 }, () => paid))), 1031)
})

test('empty results return zero and query failures are not silently reported as zero', async () => {
  assert.equal(await countPaidActiveSubscriptions(fixture([])), 0)
  await assert.rejects(countPaidActiveSubscriptions(fixture([], new Error('Query failed'))), /Query failed/)
})