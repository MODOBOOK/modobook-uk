import { test } from "node:test";
import assert from "node:assert/strict";
import { consultationNoteParts } from "./consultation-notes";

test("a note written in the Treatment stage reaches the patient's notes as Treatment notes", () => {
  const parts = consultationNoteParts({ treatment_log: { notes: "  Tolerated well, no bruising.  ", products: [] } });
  assert.deepEqual(parts, [{ label: "Treatment notes", body: "Tolerated well, no bruising." }]);
});

test("a consultation with no treatment note adds no Treatment notes entry", () => {
  const parts = consultationNoteParts({ treatment_log: { notes: "   ", products: [{ treatment: "3 Areas", quantity: 1 }] } });
  assert.deepEqual(parts.map((p) => p.label), ["Products used"]);
});
