import { test } from "node:test";
import assert from "node:assert/strict";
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
