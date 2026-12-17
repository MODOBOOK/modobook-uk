import { test } from "node:test";
import assert from "node:assert/strict";
import { consultationStage, storedStepForStage, hasInvoiceRecord } from "./consultation-steps";

test("older eight-step records open on the matching stage", () => {
  // Medical, Concerns, Assessment, Plan, Consent -> Consultation
  for (const old of [1, 2, 3, 4, 5]) assert.equal(consultationStage(old), 1);
  // Treatment log -> Treatment
  assert.equal(consultationStage(7), 2);
  // After photos and Invoice -> Aftercare
  assert.equal(consultationStage(6), 3);
  assert.equal(consultationStage(8), 3);
  assert.equal(consultationStage(null), 1);
});

test("a saved stage reopens on the same stage", () => {
  for (const stage of [1, 2, 3]) assert.equal(consultationStage(storedStepForStage(stage)), stage);
});

test("an existing invoice stays visible, an empty one does not", () => {
  assert.equal(hasInvoiceRecord(null), false);
  assert.equal(hasInvoiceRecord({}), false);
  assert.equal(hasInvoiceRecord({ items: [{ description: "", qty: 1, unitPrice: 0 }] }), false);
  assert.equal(hasInvoiceRecord({ amount: 120 }), true);
  assert.equal(hasInvoiceRecord({ items: [{ description: "Lips 1ml", qty: 1, unitPrice: 0 }] }), true);
  assert.equal(hasInvoiceRecord({ payment_link: "https://pay.example/abc" }), true);
  assert.equal(hasInvoiceRecord({ email: "patient@example.com" }), true);
  assert.equal(hasInvoiceRecord({ email: "   " }), false);
  assert.equal(hasInvoiceRecord({ include_fees: false }), true);
  assert.equal(hasInvoiceRecord({ include_fees: true }), false);
});
