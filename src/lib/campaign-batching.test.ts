import { test } from "node:test";
import assert from "node:assert/strict";
import {
  campaignAudienceSize,
  campaignBatchCount,
  planBatch,
  queueAllowance,
  shareAllowance,
} from "./campaign-batching";

const now = new Date("2026-12-16T12:00:00.000Z");

test("a campaign reaches at most 5,000 patients", () => {
  assert.equal(campaignAudienceSize(2174), 2174);
  assert.equal(campaignAudienceSize(7300), 5000);
});

test("2,174 patients go out as five batches of up to 500", () => {
  assert.equal(campaignBatchCount(2174), 5);
  assert.equal(campaignBatchCount(500), 1);
  assert.equal(campaignBatchCount(7300), 10);
});

test("the first batch releases 500 patients and books the next for 60 minutes later", () => {
  const plan = planBatch({ total: 2174, handed: 0, released: 0, nextBatchAt: null, now });
  assert.equal(plan.released, 500);
  assert.equal(plan.room, 500);
  assert.equal(plan.nextBatchAt, "2026-12-16T13:00:00.000Z");
});

test("the next batch waits until 60 minutes have passed", () => {
  const early = planBatch({ total: 2174, handed: 500, released: 500, nextBatchAt: "2026-12-16T12:59:00.000Z", now });
  assert.equal(early.released, 500);
  assert.equal(early.room, 0);
  const due = planBatch({ total: 2174, handed: 500, released: 500, nextBatchAt: "2026-12-16T12:00:00.000Z", now });
  assert.equal(due.released, 1000);
  assert.equal(due.room, 500);
});

test("the next batch waits until the previous batch has fully gone", () => {
  const plan = planBatch({ total: 2174, handed: 320, released: 500, nextBatchAt: "2026-12-16T11:00:00.000Z", now });
  assert.equal(plan.released, 500);
  assert.equal(plan.room, 180);
});

test("the last batch holds only the patients that are left", () => {
  const plan = planBatch({ total: 2174, handed: 2000, released: 2000, nextBatchAt: "2026-12-16T11:00:00.000Z", now });
  assert.equal(plan.released, 2174);
  assert.equal(plan.room, 174);
});

test("emails are only handed over while the queue has room", () => {
  assert.equal(queueAllowance(0), 45);
  assert.equal(queueAllowance(50), 10);
  assert.equal(queueAllowance(60), 0);
  assert.equal(queueAllowance(400), 0);
  assert.equal(queueAllowance(0, 45), 0);
});

test("clinics sending at the same time share each run evenly", () => {
  assert.deepEqual(shareAllowance(45, 2), [23, 22]);
  assert.deepEqual(shareAllowance(2, 3), [1, 1, 0]);
});
