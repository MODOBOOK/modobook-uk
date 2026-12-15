import { test } from "node:test";
import assert from "node:assert/strict";
import { groupVisits, visitEndTime } from "./visit-grouping";

const appt = (id: string, start: string, end: string, extra: Record<string, unknown> = {}) => ({
  id,
  patient_email: "leeanne@example.com",
  scheduled_date: "2026-12-15",
  start_time: start,
  end_time: end,
  ...extra,
});

test("back-to-back treatments are one visit led by the first start time", () => {
  const visits = groupVisits([appt("b", "18:50:00", "19:30:00"), appt("a", "18:30:00", "18:50:00")]);
  assert.equal(visits.length, 1);
  assert.deepEqual(visits[0]?.map((v) => v.id), ["a", "b"]);
  assert.equal(visits[0]?.[0]?.start_time, "18:30:00");
  assert.equal(visitEndTime(visits[0] ?? []), "19:30:00");
});

test("a separate appointment later the same day stays its own visit", () => {
  const visits = groupVisits([appt("a", "10:00:00", "10:30:00"), appt("b", "16:00:00", "16:30:00")]);
  assert.deepEqual(visits.map((v) => v.map((x) => x.id)), [["a"], ["b"]]);
});

test("different patients or different days are never merged", () => {
  const visits = groupVisits([
    appt("a", "18:30:00", "18:50:00"),
    appt("b", "18:50:00", "19:10:00", { patient_email: "other@example.com" }),
    appt("c", "18:50:00", "19:10:00", { scheduled_date: "2026-12-16" }),
  ]);
  assert.equal(visits.length, 3);
});

test("the same patient matches regardless of email capitalisation", () => {
  const visits = groupVisits([
    appt("a", "18:30:00", "18:50:00", { patient_email: "Leeanne@Example.com" }),
    appt("b", "18:50:00", "19:10:00"),
  ]);
  assert.equal(visits.length, 1);
});
