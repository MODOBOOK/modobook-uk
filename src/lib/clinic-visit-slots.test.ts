import { test } from "node:test";
import assert from "node:assert/strict";
import { clinicDayGrid, clinicDayOpenTimes, type ClinicDayBusy } from "./clinic-visit-slots";

const m = (t: string) => {
  const [h, mm] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (mm ?? 0);
};
const fmt = (list: number[]) =>
  list.map((t) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
const item = (start: string, end: string, practitionerId: string | null, kind: ClinicDayBusy["kind"]): ClinicDayBusy => ({
  start: m(start), end: m(end), practitionerId, kind,
});
const open = (over: Partial<Parameters<typeof clinicDayOpenTimes>[0]>) =>
  fmt(
    clinicDayOpenTimes({
      startMin: m("09:30"), endMin: m("10:00"), capacity: 6, busy: [],
      chosenPractitionerId: null, practitionerIds: ["callie", "rebecca"], totalDuration: 5,
      // Most cases below are a prescribing clinic booked together with an
      // ordinary treatment, where the team's diary still counts.
      clinicOnly: false,
      ...over,
    }),
  );
const ALL = ["09:30", "09:35", "09:40", "09:45", "09:50", "09:55"];

test("one practitioner off all day does not close a no-preference clinic", () => {
  assert.deepEqual(open({ busy: [item("00:00", "23:59", "rebecca", "block")] }), ALL);
});
test("a patient who chose the practitioner who is off gets no times", () => {
  assert.deepEqual(open({ busy: [item("00:00", "23:59", "rebecca", "block")], chosenPractitionerId: "rebecca" }), []);
});
test("every practitioner off closes the clinic", () => {
  assert.deepEqual(
    open({ busy: [item("00:00", "23:59", "rebecca", "block"), item("09:00", "20:00", "callie", "block")] }),
    [],
  );
});
test("a clinic-wide block closes the clinic", () => {
  assert.deepEqual(open({ busy: [item("00:00", "23:59", null, "block")] }), []);
});
test("one practitioner's ordinary appointment leaves the time open", () => {
  assert.deepEqual(open({ busy: [item("09:45", "10:00", "callie", "appointment")] }), ALL);
});
test("with a single diary, an ordinary appointment takes the time", () => {
  assert.deepEqual(
    open({ busy: [item("09:45", "10:00", null, "appointment")], practitionerIds: [] }),
    ["09:30", "09:35", "09:40"],
  );
});
test("a clinic booking takes its own time only", () => {
  assert.deepEqual(open({ busy: [item("09:30", "09:35", "callie", "clinic")] }), ALL.slice(1));
});
test("8 places in 30 minutes: times are shared, and the clinic closes at 8", () => {
  assert.equal(clinicDayGrid(m("18:30"), m("19:00"), 8).perTime, 2);
  const four = ["18:30", "18:35", "18:40", "18:50"].map((s) => item(s, s, "callie", "clinic"));
  const base = { startMin: m("18:30"), endMin: m("19:00"), capacity: 8 };
  assert.deepEqual(
    open({ ...base, busy: [...four, item("18:45", "19:00", "callie", "appointment")] }),
    ["18:30", "18:35", "18:40", "18:45", "18:50", "18:55"],
  );
  assert.deepEqual(open({ ...base, busy: [...four, item("18:30", "18:35", "rebecca", "clinic")] }), [
    "18:35", "18:40", "18:45", "18:50", "18:55",
  ]);
  assert.deepEqual(open({ ...base, busy: [...four, ...four] }), []);
});

const SKIING = [item("00:00", "23:59", "callie", "block"), item("09:00", "20:00", "rebecca", "block")];
test("prescribing clinic on its own: nobody's time off closes it", () => {
  assert.deepEqual(open({ busy: SKIING, clinicOnly: true }), ALL);
  assert.deepEqual(open({ busy: SKIING, clinicOnly: true, chosenPractitionerId: "rebecca" }), ALL);
});
test("prescribing clinic on its own: a clinic-wide block does not close it", () => {
  assert.deepEqual(open({ busy: [item("00:00", "23:59", null, "block")], clinicOnly: true }), ALL);
});
test("prescribing clinic on its own: its places still fill up", () => {
  const six = ALL.map((s) => item(s, s, "rebecca", "clinic"));
  assert.deepEqual(open({ busy: [...SKIING, ...six.slice(0, 1)], clinicOnly: true }), ALL.slice(1));
  assert.deepEqual(open({ busy: [...SKIING, ...six], clinicOnly: true }), []);
});
test("prescribing clinic booked with another treatment: time off still closes it", () => {
  assert.deepEqual(open({ busy: SKIING, clinicOnly: false }), []);
});
