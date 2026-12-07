import { test } from "node:test";
import assert from "node:assert/strict";
import { assertCanHostAssociates, canHostAssociates, canRespondToAssociateInvite } from "./associates-access";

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

test("a Solo practitioner can accept an invitation addressed to their email", () => {
  assert.equal(canRespondToAssociateInvite(
    { associate_profile_id: null, invited_email: "Associate@Example.com" },
    { id: "solo-profile", email: "associate@example.com" },
  ), true);
});

test("a Solo practitioner can respond after their profile is linked", () => {
  assert.equal(canRespondToAssociateInvite(
    { associate_profile_id: "solo-profile", invited_email: "other@example.com" },
    { id: "solo-profile", email: "associate@example.com" },
  ), true);
});

test("an invitation for somebody else remains blocked", () => {
  assert.equal(canRespondToAssociateInvite(
    { associate_profile_id: "another-profile", invited_email: "other@example.com" },
    { id: "solo-profile", email: "associate@example.com" },
  ), false);
});
