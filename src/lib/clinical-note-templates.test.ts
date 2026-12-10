import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { clinicalNoteTemplateSchema } from "./clinical-note-template-schema";

const clinic = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const owner = "33333333-3333-4333-8333-333333333333";
const staff = "44444444-4444-4444-8444-444444444444";
const outsider = "55555555-5555-4555-8555-555555555555";
async function fixture(status = "active") {
  const db = new PGlite();
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE TABLE profiles (id uuid PRIMARY KEY, user_id uuid);
    CREATE TABLE staff_members (profile_id uuid, user_id uuid, status text);
    CREATE FUNCTION is_clinic_owner(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM profiles WHERE id=p AND user_id=auth.uid()) $$;
    CREATE FUNCTION is_clinic_member(p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT is_clinic_owner(p) OR EXISTS (SELECT 1 FROM staff_members WHERE profile_id=p AND user_id=auth.uid() AND status='active') $$;
    INSERT INTO profiles VALUES ('${clinic}','${owner}'), ('${other}','${outsider}');
    INSERT INTO staff_members VALUES ('${clinic}','${staff}','${status}');`);
  await db.exec(await readFile(new URL('../../drizzle/migrations/0027_clinical_note_templates.sql', import.meta.url), 'utf8'));
  await db.query("INSERT INTO clinical_note_templates(profile_id,title,category,body) VALUES ($1,'Test template','General','Reusable wording')", [clinic]);
  return db;
}
async function signIn(db: PGlite, user: string) {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [user]);
  await db.exec("SET ROLE authenticated");
}
test("clinic owner can create, edit and delete saved templates", async () => {
  const db = await fixture(); try {
    await signIn(db, owner);
    const { rows } = await db.query<{id: string}>("INSERT INTO clinical_note_templates(profile_id,title,body) VALUES ($1,'My template','Original') RETURNING id", [clinic]);
    const id = rows[0]!.id;
    await db.query("UPDATE clinical_note_templates SET body='Edited wording' WHERE id=$1", [id]);
    assert.equal((await db.query<{body: string}>("SELECT body FROM clinical_note_templates WHERE id=$1", [id])).rows[0]?.body, 'Edited wording');
    await db.query("DELETE FROM clinical_note_templates WHERE id=$1", [id]);
    assert.equal((await db.query("SELECT * FROM clinical_note_templates WHERE id=$1", [id])).rows.length, 0);
  } finally { await db.close(); }
});
test("active staff can insert clinic wording into notes but cannot manage templates", async () => {
  const db = await fixture(); try {
    await signIn(db, staff);
    assert.equal((await db.query<{body: string}>("SELECT body FROM clinical_note_templates")).rows[0]?.body, 'Reusable wording');
    assert.equal((await db.query("UPDATE clinical_note_templates SET body='Wrong' RETURNING id")).rows.length, 0);
    assert.equal((await db.query("DELETE FROM clinical_note_templates RETURNING id")).rows.length, 0);
    await assert.rejects(db.query("INSERT INTO clinical_note_templates(profile_id,title,body) VALUES ($1,'Wrong','Wrong')", [clinic]), /row-level security/);
  } finally { await db.close(); }
});
for (const status of ['invited','revoked']) test(`${status} staff cannot read saved clinical templates`, async () => {
  const db = await fixture(status); try { await signIn(db, staff); assert.equal((await db.query('SELECT * FROM clinical_note_templates')).rows.length, 0); } finally { await db.close(); }
});
test("other-clinic owner cannot read, alter or create another clinic's templates", async () => {
  const db = await fixture(); try {
    await signIn(db, outsider);
    assert.equal((await db.query('SELECT * FROM clinical_note_templates')).rows.length, 0);
    assert.equal((await db.query("UPDATE clinical_note_templates SET body='Wrong' RETURNING id")).rows.length, 0);
    await assert.rejects(db.query("INSERT INTO clinical_note_templates(profile_id,title,body) VALUES ($1,'Wrong','Wrong')", [clinic]), /row-level security/);
  } finally { await db.close(); }
});
test("blank titles and wording cannot be saved; custom multiline wording is preserved", () => {
  const valid = {title: 'My note', category: 'Injectables', body: 'My wording\nSecond line'};
  assert.deepEqual(clinicalNoteTemplateSchema.parse(valid), valid);
  assert.equal(clinicalNoteTemplateSchema.safeParse({...valid, title: '  '}).success, false);
  assert.equal(clinicalNoteTemplateSchema.safeParse({...valid, body: '  '}).success, false);
});
