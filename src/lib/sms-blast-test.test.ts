import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { dispatchSingleBlastTest } from './sms-blast-test.server'

const clinic = '11111111-1111-4111-8111-111111111111'
const other = '22222222-2222-4222-8222-222222222222'
const blast = '33333333-3333-4333-8333-333333333333'

async function fixture() {
  const db = new PGlite()
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
    CREATE TABLE profiles (id uuid, user_id uuid);
    CREATE TABLE staff_members (profile_id uuid, user_id uuid, status text);
    CREATE TABLE sms_blasts (id uuid PRIMARY KEY, practitioner_id uuid, status text, body text);
    INSERT INTO sms_blasts VALUES ('${blast}', '${clinic}', 'draft', 'Test offer');
  `)
  await db.exec(await readFile(new URL('../../drizzle/migrations/0025_sms_blast_test_claims.sql', import.meta.url), 'utf8'))
  return db
}

async function claim(db: PGlite, id = blast, owner = clinic) {
  const result = await db.query<{ claimed: boolean }>('SELECT claim_sms_blast_test($1, $2) AS claimed', [id, owner])
  return result.rows[0]?.claimed
}

test('each blast permits exactly 1 test, including concurrent clicks and message edits', async () => {
  const db = await fixture()
  try {
    const results = await Promise.all([claim(db), claim(db), claim(db)])
    assert.equal(results.filter(Boolean).length, 1)
    await db.query("UPDATE sms_blasts SET body='Changed offer', status='awaiting_payment' WHERE id=$1", [blast])
    assert.equal(await claim(db), false)
    await db.query("UPDATE sms_blast_tests SET status='sent' WHERE blast_id=$1", [blast])
    assert.equal(await claim(db), false)
    const count = await db.query<{ count: number }>('SELECT count(*)::integer AS count FROM sms_blast_tests')
    assert.equal(count.rows[0]?.count, 1)
  } finally { await db.close() }
})

test('another clinic cannot claim a test against this clinic’s blast', async () => {
  const db = await fixture()
  try {
    assert.equal(await claim(db, blast, other), false)
    assert.equal(await claim(db), true)
  } finally { await db.close() }
})

test('repeated and simultaneous test requests contact the SMS provider only once', async () => {
  const db = await fixture()
  let messagesSent = 0
  try {
    const dispatch = () => dispatchSingleBlastTest({
      claim: async () => (await claim(db)) === true,
      send: async () => { messagesSent += 1; return { ok: true } },
      finish: async () => { await db.query("UPDATE sms_blast_tests SET status='sent' WHERE blast_id=$1", [blast]) },
    })
    const results = await Promise.allSettled([dispatch(), dispatch(), dispatch()])
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
    assert.equal(messagesSent, 1)
    await assert.rejects(dispatch(), /only send 1 test/)
    assert.equal(messagesSent, 1)
  } finally { await db.close() }
})

test('a claim failure never contacts the SMS provider', async () => {
  let messagesSent = 0
  await assert.rejects(dispatchSingleBlastTest({
    claim: async () => { throw new Error('Claim unavailable') },
    send: async () => { messagesSent += 1; return { ok: true } },
    finish: async () => {},
  }), /Claim unavailable/)
  assert.equal(messagesSent, 0)
})

test('a genuinely new blast has its own single test allowance', async () => {
  const db = await fixture()
  try {
    assert.equal(await claim(db), true)
    const next = '44444444-4444-4444-8444-444444444444'
    await db.query("INSERT INTO sms_blasts VALUES ($1, $2, 'draft', 'Next campaign')", [next, clinic])
    assert.equal(await claim(db, next), true)
    assert.equal(await claim(db, next), false)
  } finally { await db.close() }
})

test('sent blasts and deleted/recreated blast IDs cannot regain a test', async () => {
  const db = await fixture()
  try {
    await db.query("UPDATE sms_blasts SET status='sent' WHERE id=$1", [blast])
    assert.equal(await claim(db), false)
    await db.query("UPDATE sms_blasts SET status='draft' WHERE id=$1", [blast])
    assert.equal(await claim(db), true)
    await db.query('DELETE FROM sms_blasts WHERE id=$1', [blast])
    await db.query("INSERT INTO sms_blasts VALUES ($1, $2, 'draft', 'Recreated')", [blast, clinic])
    assert.equal(await claim(db), false)
    const privileges = await db.query<{ allowed: boolean }>("SELECT has_function_privilege('authenticated', 'claim_sms_blast_test(uuid,uuid)', 'execute') AS allowed")
    assert.equal(privileges.rows[0]?.allowed, false)
  } finally { await db.close() }
})