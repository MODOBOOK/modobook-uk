import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const clinic = "11111111-1111-4111-8111-111111111111";
const otherClinic = "22222222-2222-4222-8222-222222222222";
const client = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const template = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const owner = "33333333-3333-4333-8333-333333333333";
const staff = "44444444-4444-4444-8444-444444444444";

async function fixture(status = "active", staffClinic = clinic, linked = true) {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE TABLE profiles (id uuid PRIMARY KEY, user_id uuid);
    CREATE TABLE staff_members (profile_id uuid, user_id uuid, status text);
    CREATE TABLE clinic_clients (id uuid PRIMARY KEY, profile_id uuid, full_name text, email text);
    CREATE TABLE consent_templates (id uuid PRIMARY KEY, profile_id uuid, is_system boolean, name text);
    CREATE TABLE appointments (id uuid PRIMARY KEY, profile_id uuid, patient_email text, patient_name text);
    CREATE TABLE appointment_consents (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      token text DEFAULT gen_random_uuid()::text, profile_id uuid, consent_template_id uuid,
      client_id uuid, appointment_id uuid, status text, signed_at timestamptz,
      signature_name text, created_at timestamptz DEFAULT now());
    CREATE TABLE appointment_medical_forms (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      token text DEFAULT gen_random_uuid()::text, appointment_id uuid, template_id uuid,
      profile_id uuid, client_id uuid, recipient_email text, recipient_phone text);
    CREATE FUNCTION is_clinic_owner(_profile_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM profiles WHERE id=_profile_id AND user_id=auth.uid()) $$;
    CREATE FUNCTION is_clinic_staff(_profile_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM staff_members WHERE profile_id=_profile_id
        AND user_id=auth.uid() AND status='active') $$;
    CREATE FUNCTION is_clinic_member(_profile_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = public AS $$ SELECT is_clinic_owner(_profile_id) OR is_clinic_staff(_profile_id) $$;
    INSERT INTO profiles VALUES ('${clinic}', '${owner}');
    INSERT INTO staff_members VALUES ('${staffClinic}', ${linked ? `'${staff}'` : "NULL"}, '${status}');
    INSERT INTO clinic_clients VALUES ('${client}', '${clinic}', 'Test Patient', 'patient@example.test');
    INSERT INTO consent_templates VALUES ('${template}', '${clinic}', false, 'Test Consent');
    INSERT INTO appointment_consents (profile_id, consent_template_id, client_id, status)
      VALUES ('${clinic}', '${template}', '${client}', 'signed');
  `);
  await db.exec(await readFile(new URL("../../drizzle/migrations/0022_activated_staff_patient_forms.sql", import.meta.url), "utf8"));
  return db;
}

async function signIn(db: PGlite, userId: string) {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await db.exec("SET ROLE authenticated");
}

for (const [label, user] of [["clinic owner", owner], ["fully activated staff", staff]]) {
  test(`${label} can read signed consent and create both form requests`, async () => {
    const db = await fixture();
    try {
      assert.ok(user);
      await signIn(db, user);
      const { rows } = await db.query<{ status: string }>("SELECT * FROM list_consents_for_client($1)", [client]);
      assert.equal(rows.length, 1);
      assert.equal(rows[0]?.status, "signed");
      assert.equal((await db.query("SELECT * FROM send_consent_to_client($1,$2)", [client, template])).rows.length, 1);
      assert.equal((await db.query("SELECT * FROM send_medical_form_to_client($1,$2,$3,$4)", [client, template, "patient@example.test", null])).rows.length, 1);
    } finally { await db.close(); }
  });
}

for (const scenario of [
  { label: "pending invitation", status: "invited", clinic, linked: true },
  { label: "revoked staff", status: "revoked", clinic, linked: true },
  { label: "unlinked staff", status: "active", clinic, linked: false },
  { label: "other-clinic staff", status: "active", clinic: otherClinic, linked: true },
]) {
  test(`${scenario.label} cannot read or request the clinic's patient forms`, async () => {
    const db = await fixture(scenario.status, scenario.clinic, scenario.linked);
    try {
      await signIn(db, staff);
      assert.equal((await db.query("SELECT * FROM list_consents_for_client($1)", [client])).rows.length, 0);
      await assert.rejects(db.query("SELECT * FROM send_consent_to_client($1,$2)", [client, template]), /Not allowed/);
      await assert.rejects(db.query("SELECT * FROM send_medical_form_to_client($1,$2,$3,$4)", [client, template, null, null]), /Forbidden/);
    } finally { await db.close(); }
  });
}