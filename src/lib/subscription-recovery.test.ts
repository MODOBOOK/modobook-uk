import { test } from "node:test";
import assert from "node:assert/strict";
import type Stripe from "stripe";
import { syncRecoveryPaymentMethod } from "./subscription-recovery.server";

function fixture(status = "paid", customer = "louise", recovery = true) {
  const writes: unknown[] = [];
  const stripe = {
    subscriptions: {
      list: async () => ({ data: [{ id: "renewal", status: "trialing", default_payment_method: "declined-card", metadata: recovery ? { recovery_invoice_id: "november" } : {} }] }),
      update: async (id: string, patch: unknown) => { writes.push({ id, patch }); },
    },
    invoices: { retrieve: async () => ({ customer, status, amount_paid: status === "paid" ? 5999 : 0, amount_remaining: status === "paid" ? 0 : 5999, payment_intent: { status: "succeeded", customer, payment_method: "new-card" } }) },
    customers: { update: async (id: string, patch: unknown) => { writes.push({ id, patch }); } },
  } as unknown as Stripe;
  return { stripe, writes };
}

test("Louise's collected £59.99 November invoice supplies the card for her renewal", async () => {
  const { stripe, writes } = fixture();
  await syncRecoveryPaymentMethod(stripe, "louise");
  assert.deepEqual(writes, [
    { id: "louise", patch: { invoice_settings: { default_payment_method: "new-card" } } },
    { id: "renewal", patch: { default_payment_method: "new-card" } },
  ]);
});
test("unpaid November invoice cannot change the renewal card", async () => {
  const { stripe, writes } = fixture("open");
  await syncRecoveryPaymentMethod(stripe, "louise");
  assert.equal(writes.length, 0);
});
test("another clinic's invoice cannot change Louise's renewal card", async () => {
  const { stripe, writes } = fixture("paid", "other-clinic");
  await syncRecoveryPaymentMethod(stripe, "louise");
  assert.equal(writes.length, 0);
});
test("ordinary subscriptions are not altered by recovery handling", async () => {
  const { stripe, writes } = fixture("paid", "louise", false);
  await syncRecoveryPaymentMethod(stripe, "louise");
  assert.equal(writes.length, 0);
});