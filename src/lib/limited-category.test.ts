import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chainLimitedState,
  isArchivedCategory,
  isCategoryOpenToPatients,
  limitedState,
} from "./limited-category";

const now = new Date("2026-12-29T12:00:00Z").getTime();
const past = "2026-12-27T00:00:00Z";
const future = "2027-01-10T00:00:00Z";

test("a limited-time category past its end date is archived, not open", () => {
  const boxingDay = { id: "a", is_limited: true, limited_starts_at: "2026-12-26T00:00:00Z", limited_ends_at: past };
  assert.equal(limitedState(boxingDay, now), "ended");
  assert.equal(isArchivedCategory(boxingDay, now), true);
  assert.equal(isCategoryOpenToPatients([boxingDay], "a", now), false);
});

test("a running limited-time category is open and not archived", () => {
  const c = { id: "a", is_limited: true, limited_starts_at: past, limited_ends_at: future };
  assert.equal(limitedState(c, now), "live");
  assert.equal(isArchivedCategory(c, now), false);
  assert.equal(isCategoryOpenToPatients([c], "a", now), true);
});

test("ordinary categories are never archived, even with stale dates", () => {
  const c = { id: "a", is_limited: false, limited_ends_at: past };
  assert.equal(limitedState(c, now), "none");
  assert.equal(isCategoryOpenToPatients([c], "a", now), true);
});

test("restoring with a new end date reopens the category", () => {
  const c = { id: "a", is_limited: true, limited_ends_at: past };
  assert.equal(isArchivedCategory(c, now), true);
  assert.equal(isCategoryOpenToPatients([{ ...c, limited_ends_at: future }], "a", now), true);
});

test("subcategories of an ended category are closed too", () => {
  const cats = [
    { id: "parent", is_limited: true, limited_ends_at: past },
    { id: "child", parent_id: "parent", is_limited: false },
  ];
  assert.equal(chainLimitedState(cats, "child", now), "ended");
  assert.equal(isCategoryOpenToPatients(cats, "child", now), false);
});

test("not-yet-started and undated limited categories stay hidden without being archived", () => {
  const upcoming = { id: "a", is_limited: true, limited_starts_at: future };
  const undated = { id: "b", is_limited: true };
  assert.equal(limitedState(upcoming, now), "upcoming");
  assert.equal(limitedState(undated, now), "unscheduled");
  assert.equal(isArchivedCategory(upcoming, now), false);
  assert.equal(isArchivedCategory(undated, now), false);
  assert.equal(isCategoryOpenToPatients([upcoming, undated], "a", now), false);
  assert.equal(isCategoryOpenToPatients([upcoming, undated], "b", now), false);
});

test("no category means nothing closes the treatment", () => {
  assert.equal(isCategoryOpenToPatients([], null, now), true);
});
