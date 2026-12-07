import { test } from "node:test";
import assert from "node:assert/strict";
import { isSoloLockedRoute } from "./menu-groups";

test("Solo practitioners can open Associates to answer clinic invitations", () => {
  assert.equal(isSoloLockedRoute("/dashboard/associates"), false);
  assert.equal(isSoloLockedRoute("/dashboard/associates/"), false);
});

test("Solo practitioners cannot open host-clinic associate detail pages", () => {
  assert.equal(isSoloLockedRoute("/dashboard/associates/associate-123"), true);
});

test("other Collective-only areas remain locked for Solo practitioners", () => {
  assert.equal(isSoloLockedRoute("/dashboard/compliance"), true);
  assert.equal(isSoloLockedRoute("/dashboard/room-rental"), true);
  assert.equal(isSoloLockedRoute("/dashboard/training"), true);
});

test("ordinary dashboard pages remain available", () => {
  assert.equal(isSoloLockedRoute("/dashboard/patients"), false);
});
