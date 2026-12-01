import { test } from "node:test";
import assert from "node:assert/strict";
import { faceMapSummary, faceMapSvg, hasMarks } from "./face-map-svg";

const map = { pins: [{ x: 50, y: 60, product: "Botox", amount: "4u", category: "anti-wrinkle" }, { x: 70, y: 60, product: "Botox", amount: "4u", category: "anti-wrinkle" }], strokes: [] };

test("groups injection sites by product and amount", () => {
  assert.deepEqual(faceMapSummary(map), [{ color: "#2563eb", product: "Botox", amount: "4u", count: 2 }]);
});
test("draws every pin and escapes text", () => {
  const svg = faceMapSvg({ pins: [{ x: 1, y: 2, amount: "<b>" }], strokes: [] });
  assert.ok(svg.includes("&lt;b&gt;"));
  assert.equal(svg.match(/<circle cx="1"/g)?.length, 1);
});
test("empty maps have no marks", () => {
  assert.equal(hasMarks({ pins: [], strokes: [] }), false);
});
