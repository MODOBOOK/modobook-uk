import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const clinic = "923273db-7d94-4257-855c-93ff890ab9fd";
const otherClinic = "11111111-1111-4111-8111-111111111111";

async function fixture() {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE profiles (id uuid PRIMARY KEY, created_at timestamptz);
    CREATE TABLE practitioner_subscriptions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid,
      status text, suspended_at timestamptz, comped boolean DEFAULT false,
      trial_end timestamptz, current_period_end timestamptz);
    INSERT INTO practitioner_subscriptions (profile_id, status, trial_end)
      VALUES ('${clinic}', 'active', now() - interval '90 days'),
             ('${otherClinic}', 'active', now() - interval '90 days');
  `);
  await db.exec(await readFile(new URL("../../supabase/migrations/20260819123840_3ebaf34e-6504-4d4a-8818-4ac53bcde675.sql", import.meta.url), "utf8"));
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