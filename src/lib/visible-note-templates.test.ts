import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleNoteTemplates } from "./visible-note-templates";
import { templatesForScope } from "./note-templates";

const saved = [{ id: "custom-note", title: "My wording", category: "General", body: "Custom wording" }];
for (const scope of ["note", "assessment", "plan", "aftercare"] as const) {
  test(`${scope}: system templates can be switched off without hiding custom notes`, () => {
    const result = visibleNoteTemplates(saved, scope, false);
    assert.deepEqual(result.map((t) => t.id), ["custom-note"]);
    assert.equal(result[0]?.body, "Custom wording");
  });
  test(`${scope}: switching on restores system templates alongside custom notes`, () => {
    assert.deepEqual(visibleNoteTemplates(saved, scope, true).map((t) => t.id), ["custom-note", ...templatesForScope(scope).map((t) => t.id)]);
    assert.ok(templatesForScope(scope).length > 0);
  });
}
test("off with no custom notes offers no templates", () => {
  assert.deepEqual(visibleNoteTemplates([], "note", false), []);
});