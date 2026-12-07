import { test } from "node:test";
import assert from "node:assert/strict";
import { assertCanHostAssociates, canHostAssociates } from "./associates-access";

test("Solo practitioners cannot use clinic-hosting controls", () => {
  assert.equal(canHostAssociates({ plan_tier: "solo" }), false);
  assert.throws(() => assertCanHostAssociates({ plan_tier: "solo" }), /MODO Collective/);
});

test("Collective practitioners can host when the feature is enabled", () => {
  assert.equal(canHostAssociates({ plan_tier: "collective" }), true);
  assert.doesNotThrow(() => assertCanHostAssociates({ plan_tier: "collective" }));
});

test("existing clinics without a Solo tier keep their current hosting access", () => {
  assert.equal(canHostAssociates({ plan_tier: null }), true);
  assert.equal(canHostAssociates({}), true);
});
