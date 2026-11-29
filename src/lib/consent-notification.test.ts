import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const clinic = "11111111-1111-4111-8111-111111111111";
const otherClinic = "22222222-2222-4222-8222-222222222222";

async function fixture() {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE appointments (id uuid PRIMARY KEY, profile_id uuid, patient_name text);
    CREATE TABLE clinic_clients (id uuid PRIMARY KEY, profile_id uuid, full_name text);
    CREATE TABLE appointment_consents (id uuid PRIMARY KEY, profile_id uuid, appointment_id uuid,
      client_id uuid, signature_name text, status text);
    CREATE TABLE notifications (profile_id uuid, body text, entity_id uuid);
    CREATE FUNCTION create_notification(uuid,text,text,text,text,text,uuid,text)
      RETURNS void LANGUAGE sql AS 'INSERT INTO notifications VALUES ($1,$4,$7)';
  `);
  await db.exec(await readFile(new URL("../../drizzle/migrations/0021_consent_notification_patient_name.sql", import.meta.url), "utf8"));
  await db.exec(`CREATE TRIGGER consent_signed AFTER UPDATE OF status ON appointment_consents
    FOR EACH ROW EXECUTE FUNCTION notify_consent_signed();`);
  return db;
}

test("signed consent resolves the appointment patient rather than the signature", async () => {
  const db = await fixture();
  try {
    await db.exec(`
      INSERT INTO appointments VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','${clinic}','Lauren Brunton');
      INSERT INTO appointment_consents VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','${clinic}',
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',NULL,'Different signer','pending');
      UPDATE appointment_consents SET status='signed';
    `);
    const { rows } = await db.query<{ body: string; profile_id: string }>("SELECT * FROM notifications");
    assert.equal(rows.length, 1);
    assert.ok(rows[0]?.body.startsWith("Lauren Brunton"));
    assert.equal(rows[0]?.profile_id, clinic);
    await db.exec("UPDATE appointment_consents SET status='signed'");
    assert.equal((await db.query("SELECT * FROM notifications")).rows.length, 1);
  } finally { await db.close(); }
});

test("standalone consent resolves its clinic patient and notifies that clinic", async () => {
  const db = await fixture();
  try {
    await db.exec(`
      INSERT INTO clinic_clients VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','${clinic}','Standalone Patient');
      INSERT INTO appointment_consents VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','${clinic}',NULL,
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Different signer','pending');
      UPDATE appointment_consents SET status='signed';
    `);
    const { rows } = await db.query<{ body: string; profile_id: string }>("SELECT * FROM notifications");
    assert.equal(rows.length, 1);
    assert.ok(rows[0]?.body.startsWith("Standalone Patient"));
    assert.equal(rows[0]?.profile_id, clinic);
  } finally { await db.close(); }
});

test("consent name lookup never borrows a different clinic's patient", async () => {
  const db = await fixture();
  try {
    await db.exec(`
      INSERT INTO appointments VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','${otherClinic}','Private Patient');
      INSERT INTO clinic_clients VALUES ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','${otherClinic}','Private Client');
      INSERT INTO appointment_consents VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','${clinic}',
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','cccccccc-cccc-4ccc-8ccc-cccccccccccc','Fallback Signer','pending');
      UPDATE appointment_consents SET status='signed';
    `);
    const { rows } = await db.query<{ body: string; profile_id: string }>("SELECT * FROM notifications");
    assert.equal(rows.length, 1);
    assert.ok(rows[0]?.body.startsWith("Fallback Signer"));
    assert.equal(rows[0]?.profile_id, clinic);
  } finally { await db.close(); }
});