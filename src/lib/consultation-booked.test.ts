import { test } from "node:test";
import assert from "node:assert/strict";
import { bookedNotLogged, bookedToProduct, guessProductCategory, loadsAutomatically, pickBookedVisit } from "./consultation-booked";

const appt = (id: string, date: string, time: string, name: string | null, price: number | null = 100) => ({
  id, scheduled_date: date, start_time: time, treatment_name_snapshot: name, treatment_price_snapshot: price,
});

test("today's booking is loaded, with every treatment of the visit in time order", () => {
  const visit = pickBookedVisit(
    [appt("b", "2026-12-19", "12:00:00", "2ml Dermal Filler", 195), appt("a", "2026-12-19", "11:30:00", "3 Areas Relfydess", 200), appt("old", "2026-12-02", "13:30:00", "Review", 0)],
    "2026-12-02", "2026-12-19",
  );
  assert.equal(visit?.basis, "today");
  assert.deepEqual(visit?.items, [
    { appointment_id: "a", name: "3 Areas Relfydess", price: "200.00" },
    { appointment_id: "b", name: "2ml Dermal Filler", price: "195.00" },
  ]);
});

test("with nothing booked today, the consultation day's booking is used, then the next, then the last", () => {
  const list = [appt("p", "2026-11-01", "10:00:00", "Lips"), appt("c", "2026-12-10", "10:00:00", "3 Areas"), appt("n", "2026-12-25", "10:00:00", "Profhilo")];
  assert.equal(pickBookedVisit(list, "2026-12-10", "2026-12-17")?.basis, "consultation_day");
  const upcoming = pickBookedVisit(list, "2026-06-29", "2026-12-17");
  assert.equal(upcoming?.basis, "upcoming");
  assert.equal(upcoming?.date, "2026-12-25");
  const previous = pickBookedVisit(list, "2026-06-29", "2026-12-30");
  assert.equal(previous?.basis, "previous");
  assert.equal(previous?.date, "2026-12-25");
  assert.equal(pickBookedVisit([appt("x", "2026-12-17", "10:00:00", null)], "2026-12-17", "2026-12-17"), null);
});

test("only today's or the consultation day's booking fills in without asking", () => {
  assert.equal(loadsAutomatically("today"), true);
  assert.equal(loadsAutomatically("consultation_day"), true);
  assert.equal(loadsAutomatically("upcoming"), false);
  assert.equal(loadsAutomatically("previous"), false);
});

test("a booked treatment becomes a product entry with its name, price and likely type", () => {
  assert.deepEqual(bookedToProduct({ appointment_id: "a", name: "3 Areas Relfydess", price: "200.00" }), {
    appointment_id: "a", treatment: "3 Areas Relfydess", quantity: "1", category: "anti-wrinkle", price: "200.00",
  });
  assert.deepEqual(bookedToProduct({ appointment_id: "r", name: "Review", price: null }), { appointment_id: "r", treatment: "Review", quantity: "1" });
  assert.equal(guessProductCategory("2ml Dermal Filler"), "dermal-fillers");
  assert.equal(guessProductCategory("Lip flip"), "anti-wrinkle");
  assert.equal(guessProductCategory("Polynucleotides — under eye"), "polynucleotides");
  assert.equal(guessProductCategory("Skin booster — session 2"), "skin-boosters");
  assert.equal(guessProductCategory("Obagi Microneedling Facial"), "microneedling");
  assert.equal(guessProductCategory("Botox Review 2-3 weeks"), undefined);
});

test("a booked treatment already in the list is not offered again", () => {
  const items = [{ appointment_id: "a", name: "3 Areas", price: null }, { appointment_id: "b", name: "Lips", price: null }];
  assert.deepEqual(bookedNotLogged(items, [{ appointment_id: "a" }, {}]).map((i) => i.appointment_id), ["b"]);
});
