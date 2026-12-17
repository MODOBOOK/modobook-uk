import { test } from "node:test";
import assert from "node:assert/strict";
import { aftercareEmailBody, attachedAftercareForms, toggleAftercareForm } from "./consultation-aftercare";

const lip = { id: "t1", name: "Lip filler", body_html: "<p>Avoid heat for 24 hours.</p><ul><li>No kissing</li></ul>" };

test("attaching a form keeps a readable copy of its wording, and attaching it again removes it", () => {
  const attached = toggleAftercareForm([], lip);
  assert.deepEqual(attached, [{ id: "t1", name: "Lip filler", body: "Avoid heat for 24 hours.\n• No kissing" }]);
  assert.deepEqual(toggleAftercareForm(attached, lip), []);
});

test("the aftercare email carries the written advice and every attached form", () => {
  const body = aftercareEmailBody({
    patientName: "Leanne Coventry",
    clinicName: "Kerri Roma",
    advice: "  Ice if swollen.  ",
    forms: toggleAftercareForm([], lip),
  });
  assert.ok(body);
  assert.match(body, /^Hi Leanne,/);
  assert.match(body, /Ice if swollen\./);
  assert.match(body, /Lip filler\nAvoid heat for 24 hours\./);
});

test("nothing is emailed when there is no advice and no form", () => {
  assert.equal(aftercareEmailBody({ patientName: "A", clinicName: "C", advice: "  ", forms: [] }), null);
  assert.equal(aftercareEmailBody({ clinicName: "C", forms: [{ name: "Empty", body: "<p> </p>" }] }), null);
});

test("forms saved on a record are read back, skipping malformed entries", () => {
  const forms = attachedAftercareForms({ aftercare_forms: [{ id: "a", name: "A", body: "x" }, null, { id: 1 }] });
  assert.deepEqual(forms, [{ id: "a", name: "A", body: "x" }]);
});
