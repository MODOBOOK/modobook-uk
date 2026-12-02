import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const clinic = "923273db-7d94-4257-855c-93ff890ab9fd";
const otherClinic = "11111111-1111-4111-8111-111111111111";

async function fixture() {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE platform_invoices (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid, status text, amount_remaining_cents integer DEFAULT 2999, attempt_count integer DEFAULT 0, last_payment_error text, created_at timestamptz DEFAULT now());
    CREATE TABLE profiles (id uuid PRIMARY KEY, created_at timestamptz);
    CREATE TABLE practitioner_subscriptions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid,
      status text, suspended_at timestamptz, comped boolean DEFAULT false,
      trial_end timestamptz, current_period_end timestamptz, cancel_at_period_end boolean DEFAULT false);
    INSERT INTO practitioner_subscriptions (profile_id, status, trial_end)
      VALUES ('${clinic}', 'active', now() - interval '90 days'),
             ('${otherClinic}', 'active', now() - interval '90 days');
  `);
  await db.exec(await readFile(new URL("../../supabase/migrations/20260819123840_3ebaf34e-6504-4d4a-8818-4ac53bcde675.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../../drizzle/migrations/0023_subscription_payment_lock.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../../drizzle/migrations/0024_subscription_cancellation_period_access.sql", import.meta.url), "utf8"));
  return db;
}

test("NA Aesthetics' canceled subscription locks its dashboard without locking another paid clinic", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET status='canceled' WHERE profile_id=$1", [clinic]);
    const own = await db.query<{ has_access: boolean; state: string }>("SELECT * FROM practitioner_billing_status($1)", [clinic]);
    const other = await db.query<{ has_access: boolean }>("SELECT * FROM practitioner_billing_status($1)", [otherClinic]);
    assert.equal(own.rows[0]?.has_access, false);
    assert.equal(own.rows[0]?.state, "blocked");
    assert.equal(other.rows[0]?.has_access, true);
  } finally { await db.close(); }
});

test("a confirmed active renewal restores the locked clinic's dashboard", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET status='canceled' WHERE profile_id=$1", [clinic]);
    const before = await db.query<{ has_access: boolean }>("SELECT * FROM practitioner_billing_status($1)", [clinic]);
    assert.equal(before.rows[0]?.has_access, false);
    await db.query("UPDATE practitioner_subscriptions SET status='active' WHERE profile_id=$1", [clinic]);
    const after = await db.query<{ has_access: boolean }>("SELECT * FROM practitioner_billing_status($1)", [clinic]);
    assert.equal(after.rows[0]?.has_access, true);
  } finally { await db.close(); }
});
async function failedInvoice(db: PGlite, age: string) {
  await db.query("INSERT INTO platform_invoices (profile_id, status, last_payment_error, payment_failed_at) VALUES ($1, 'open', 'Payment failed', now() - $2::interval)", [clinic, age]);
}
async function access(db: PGlite) {
  const result = await db.query<{ dashboard: boolean; public: boolean }>("SELECT (SELECT has_access FROM practitioner_billing_status($1)) AS dashboard, public_booking_payment_access($1) AS public", [clinic]);
  return result.rows[0];
}

for (const status of ['active', 'canceled']) {
  test(`${status} cancellation retains access before the next billing cycle and locks exactly at its end`, async () => {
    const db = await fixture();
    try {
      await db.query("UPDATE practitioner_subscriptions SET status=$2, cancel_at_period_end=true, current_period_end=now() + interval '10 days' WHERE profile_id=$1", [clinic, status]);
      assert.deepEqual(await access(db), { dashboard: true, public: true });
      // One transaction gives the update and both access checks the same now().
      await db.exec('BEGIN');
      await db.query("UPDATE practitioner_subscriptions SET current_period_end=now() WHERE profile_id=$1", [clinic]);
      assert.deepEqual(await access(db), { dashboard: false, public: false });
      await db.exec('COMMIT');
      const other = await db.query<{ has_access: boolean }>("SELECT * FROM practitioner_billing_status($1)", [otherClinic]);
      assert.equal(other.rows[0]?.has_access, true);
    } finally { await db.close(); }
  });
}

test("a canceled subscription retains its remaining paid time even without the scheduled-cancellation flag", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET status='canceled', current_period_end=now() + interval '10 days' WHERE profile_id=$1", [clinic]);
    assert.deepEqual(await access(db), { dashboard: true, public: true });
  } finally { await db.close(); }
});

test("cancellation with no known paid period end cannot keep access open", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET cancel_at_period_end=true WHERE profile_id=$1", [clinic]);
    assert.deepEqual(await access(db), { dashboard: false, public: false });
  } finally { await db.close(); }
});

test("canceling never overrides failed-payment locks or extends booking access beyond the paid period", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET cancel_at_period_end=true, current_period_end=now() + interval '10 days' WHERE profile_id=$1", [clinic]);
    await failedInvoice(db, '0 seconds');
    assert.deepEqual(await access(db), { dashboard: false, public: true });
    await db.query("UPDATE practitioner_subscriptions SET current_period_end=now() - interval '1 second' WHERE profile_id=$1", [clinic]);
    assert.deepEqual(await access(db), { dashboard: false, public: false });
    await db.query("UPDATE platform_invoices SET status='paid', amount_remaining_cents=0");
    assert.deepEqual(await access(db), { dashboard: false, public: false });
  } finally { await db.close(); }
});

test("resuming before period end removes the scheduled cancellation cutoff", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET cancel_at_period_end=true, current_period_end=now() + interval '10 days' WHERE profile_id=$1", [clinic]);
    assert.deepEqual(await access(db), { dashboard: true, public: true });
    await db.query("UPDATE practitioner_subscriptions SET cancel_at_period_end=false, current_period_end=now() - interval '1 second' WHERE profile_id=$1", [clinic]);
    assert.deepEqual(await access(db), { dashboard: true, public: true });
  } finally { await db.close(); }
});

test("failed collection locks the dashboard immediately even when reconciliation reports active", async () => {
  const db = await fixture();
  try {
    assert.equal((await access(db))?.dashboard, true);
    await failedInvoice(db, '0 seconds');
    assert.equal((await access(db))?.dashboard, false);
    const other = await db.query<{ allowed: boolean }>("SELECT public_booking_payment_access($1) AS allowed", [otherClinic]);
    assert.equal(other.rows[0]?.allowed, true);
  } finally { await db.close(); }
});

test("public bookings remain open within the three-day failed-payment grace period", async () => {
  const db = await fixture();
  try {
    await failedInvoice(db, '2 days 23 hours 59 minutes');
    assert.equal((await access(db))?.public, true);
  } finally { await db.close(); }
});

test("public bookings close at the three-day deadline", async () => {
  const db = await fixture();
  try {
    await failedInvoice(db, '3 days');
    assert.equal((await access(db))?.public, false);
  } finally { await db.close(); }
});

test("payment retries and invoice updates never restart the three-day clock", async () => {
  const db = await fixture();
  try {
    await failedInvoice(db, '4 days');
    const before = await db.query<{ payment_failed_at: string }>("SELECT payment_failed_at::text FROM platform_invoices");
    await db.query("UPDATE platform_invoices SET attempt_count=2, last_payment_error=NULL, payment_failed_at=now()");
    const after = await db.query<{ payment_failed_at: string }>("SELECT payment_failed_at::text FROM platform_invoices");
    assert.equal(after.rows[0]?.payment_failed_at, before.rows[0]?.payment_failed_at);
    assert.equal((await access(db))?.public, false);
  } finally { await db.close(); }
});

test("collecting the outstanding invoice automatically restores dashboard and public access", async () => {
  const db = await fixture();
  try {
    await failedInvoice(db, '4 days');
    assert.equal((await access(db))?.dashboard, false);
    assert.equal((await access(db))?.public, false);
    await db.query("UPDATE platform_invoices SET status='paid', amount_remaining_cents=0");
    assert.equal((await access(db))?.dashboard, true);
    assert.equal((await access(db))?.public, true);
  } finally { await db.close(); }
});

test("paying a different invoice cannot unlock an unpaid failed invoice", async () => {
  const db = await fixture();
  try {
    await failedInvoice(db, '4 days');
    await db.query("INSERT INTO platform_invoices (profile_id, status, amount_remaining_cents) VALUES ($1, 'paid', 0)", [clinic]);
    assert.equal((await access(db))?.dashboard, false);
    assert.equal((await access(db))?.public, false);
  } finally { await db.close(); }
});

test("future sign-ups lose dashboard access immediately and public bookings after three days on failure", async () => {
  const db = await fixture();
  try {
    await db.query("UPDATE practitioner_subscriptions SET status='trialing', trial_end=now() + interval '30 days' WHERE profile_id=$1", [clinic]);
    await failedInvoice(db, '0 seconds');
    assert.equal((await access(db))?.dashboard, false);
    assert.equal((await access(db))?.public, true);
    // The first failure is immutable: age a fresh invoice to simulate the boundary.
    await db.query("DELETE FROM platform_invoices WHERE profile_id=$1", [clinic]);
    await failedInvoice(db, '3 days');
    assert.equal((await access(db))?.public, false);
  } finally { await db.close(); }
});
