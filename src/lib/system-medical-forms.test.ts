import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canDeleteSystemForm, isEditableFormSchema } from "./system-medical-forms";

test("a system form nothing depends on can be deleted", () => {
  assert.equal(canDeleteSystemForm({ treatments: 0, submissions: 0 }), true);
});

test("a system form attached to a treatment cannot be deleted", () => {
  assert.equal(canDeleteSystemForm({ treatments: 1, submissions: 0 }), false);
});

test("a system form ever sent to a patient cannot be deleted", () => {
  assert.equal(canDeleteSystemForm({ treatments: 0, submissions: 1 }), false);
});

test("only the step-based layout is editable, so older layouts are never overwritten", () => {
  assert.equal(isEditableFormSchema({ steps: [{ id: "a", title: "A", elements: [] }] }), true);
  assert.equal(isEditableFormSchema([]), false);
  assert.equal(isEditableFormSchema({ steps: [] }), false);
  assert.equal(isEditableFormSchema(null), false);
});

test("shared-form write restrictions cannot be bypassed by permissive clinic staff policies", () => {
  const sql = readFileSync(new URL("../../drizzle/migrations/0034_restrict_system_medical_form_writes.sql", import.meta.url), "utf8");
  const statements = sql.split(";").map((s) => s.trim()).filter(Boolean);
  for (const command of ["INSERT", "UPDATE", "DELETE"]) {
    const policy = statements.find((s) => s.includes(`FOR ${command} TO authenticated`));
    assert.ok(policy, `${command} must have a policy`);
    assert.match(policy, /AS RESTRICTIVE/);
    assert.match(policy, /is_system = false OR \(profile_id IS NULL AND/);
    assert.match(policy, /public\.has_role\(\(SELECT auth\.uid\(\)\), 'admin'::public\.app_role\)/);
    if (command !== "INSERT") assert.match(policy, /USING \(/);
    if (command !== "DELETE") assert.match(policy, /WITH CHECK \(/);
  }
});
