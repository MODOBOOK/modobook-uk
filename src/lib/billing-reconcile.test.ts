import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconcileBilling } from './billing-reconcile-core.server';

const profileId = '11111111-1111-4111-8111-111111111111';
function fixture(status = 'active', local = true) {
  const sub: any = { id: 'sub_modo', customer: 'cus_modo', status, cancel_at_period_end: false,
    metadata: { kind: 'platform_subscription', profile_id: profileId },
    items: { data: [{ id: 'item', price: { id: 'legacy-price' }, quantity: 1, current_period_end: 1796000000 }] } };
  const invoices: any[] = [];
  const subscriptions = [sub];
  const writes: { table: string; data: any }[] = [];
  const existing = local ? { id: 'local-sub', stripe_subscription_id: sub.id, stripe_customer_id: sub.customer } : null;
  const db = { from(table: string) {
    const chain: any = {
      select() { return chain; }, eq() { return chain; },
      maybeSingle: async () => ({ data: existing, error: null }),
      update(data: any) { writes.push({ table, data }); return chain; },
      insert: async (data: any) => { writes.push({ table, data }); return { error: null }; },
      upsert: async (data: any) => { writes.push({ table, data }); return { error: null }; },
      then(resolve: any) { resolve({ error: null }); },
    }; return chain;
  } };
  const stream = (values: any[]) => ({ async *[Symbol.asyncIterator]() { for (const value of values) yield value; } });
  const stripe = {
    subscriptions: { retrieve: async () => sub, list: () => stream(subscriptions) },
    invoices: { list: () => stream(invoices) },
    customers: { search: async () => ({ data: [] }), list: async () => ({ data: [{ id: 'cus_modo' }] }) },
  };
  return { db, stripe, sub, invoices, subscriptions, writes };
}
function failedInvoice() {
  return { id: 'inv_failed', parent: { subscription_details: { subscription: 'sub_modo' } },
    status: 'open', amount_due: 5999, amount_remaining: 5999, attempt_count: 3,
    created: 1796000000, status_transitions: { finalized_at: 1796000010 } };
}

test('missed Stripe cancellations synchronize accessible clinics without changing their legacy plan', async () => {
  const f = fixture('canceled');
  assert.equal(await reconcileBilling(f.stripe, f.db, profileId), true);
  const patch = f.writes.find(w => w.table === 'practitioner_subscriptions')?.data;
  assert.equal(patch?.status, 'canceled');
  assert.equal('plan_id' in patch, false);
  assert.equal('custom_price_cents' in patch, false);
});

test('missed failed invoices are mirrored before active status, preserving £59.99 arrears', async () => {
  const f = fixture(); f.invoices.push(failedInvoice());
  await reconcileBilling(f.stripe, f.db, profileId);
  assert.equal(f.writes[0]?.table, 'platform_invoices');
  assert.equal(f.writes[0]?.data.amount_remaining_cents, 5999);
  assert.equal(f.writes[0]?.data.payment_failed_at, new Date(1796000010 * 1000).toISOString());
});

test('missed recovery records the paid invoice with zero arrears', async () => {
  const f = fixture(); f.invoices.push({ ...failedInvoice(), status: 'paid', amount_remaining: 0, amount_paid: 5999 });
  await reconcileBilling(f.stripe, f.db, profileId);
  assert.equal(f.writes[0]?.data.status, 'paid');
  assert.equal(f.writes[0]?.data.amount_remaining_cents, 0);
  assert.equal(f.writes[0]?.data.payment_failed_at, null);
});

test('future sign-ups also synchronize failed collection and remain tied to their own profile', async () => {
  const f = fixture('past_due', false); f.invoices.push(failedInvoice());
  await reconcileBilling(f.stripe, f.db, profileId, 'clinic@example.com');
  const patch = f.writes.find(w => w.table === 'practitioner_subscriptions')?.data;
  assert.equal(patch?.profile_id, profileId);
  assert.equal(patch?.status, 'past_due');
  assert.equal(f.writes[0]?.data.amount_remaining_cents, 5999);
});

test('email lookup cannot attach another clinic subscription or invoices', async () => {
  const f = fixture('active', false); f.sub.metadata.profile_id = 'another-clinic'; f.invoices.push(failedInvoice());
  assert.equal(await reconcileBilling(f.stripe, f.db, profileId, 'shared@example.com'), false);
  assert.equal(f.writes.length, 0);
});

test('invoice pagination reaches failures beyond the first 100 invoices', async () => {
  const f = fixture();
  for (let i = 0; i < 100; i++) f.invoices.push({ ...failedInvoice(), id: `paid-${i}`, status: 'paid', amount_remaining: 0 });
  f.invoices.push(failedInvoice());
  await reconcileBilling(f.stripe, f.db, profileId);
  assert.equal(f.writes.filter(w => w.table === 'platform_invoices').length, 101);
  assert.equal(f.writes[100]?.data.amount_remaining_cents, 5999);
});

test('a live replacement subscription cannot discard old failed invoices', async () => {
  const f = fixture('canceled'); f.invoices.push(failedInvoice());
  f.subscriptions.unshift({ ...f.sub, id: 'sub_replacement', status: 'trialing' });
  await reconcileBilling(f.stripe, f.db, profileId);
  assert.equal(f.writes[0]?.data.stripe_subscription_id, 'sub_modo');
  assert.equal(f.writes[0]?.data.amount_remaining_cents, 5999);
  assert.equal(f.writes[1]?.data.stripe_subscription_id, 'sub_replacement');
});