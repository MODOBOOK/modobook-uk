import { test } from "node:test";
import assert from "node:assert/strict";
import { consultationNoteParts, consultationDiagram } from "./consultation-notes";

test("a note written in the Treatment stage reaches the patient's notes as Treatment notes", () => {
  const parts = consultationNoteParts({ treatment_log: { notes: "  Tolerated well, no bruising.  ", products: [] } });
  assert.deepEqual(parts, [{ label: "Treatment notes", body: "Tolerated well, no bruising." }]);
});

test("a consultation with no treatment note adds no Treatment notes entry", () => {
  const parts = consultationNoteParts({ treatment_log: { notes: "   ", products: [{ treatment: "3 Areas", quantity: 1 }] } });
  assert.deepEqual(parts.map((p) => p.label), ["Products used"]);
});

const marked = { pins: [{ x: 1, y: 2, product: "Botox", amount: "4u" }, { x: 3, y: 4, product: "Botox", amount: "4u" }], strokes: [] };

test("a completed consultation's face map reaches the patient's notes as a Treatment diagram", () => {
  const d = consultationDiagram({ status: "completed", treatment_log: { face_map: marked } });
  assert.equal(d?.label, "Treatment diagram");
  assert.equal(d?.body, "Botox · 4u ×2");
  assert.equal(d?.face_map.pins.length, 2);
});

test("a face map on a consultation that is not completed stays off the patient's notes", () => {
  assert.equal(consultationDiagram({ status: "in_progress", treatment_log: { face_map: marked } }), null);
});

test("a completed consultation with nothing marked adds no Treatment diagram", () => {
  assert.equal(consultationDiagram({ status: "completed", treatment_log: { face_map: { pins: [], strokes: [] } } }), null);
});
