import { test } from "node:test";
import assert from "node:assert/strict";
import { flaggedCount, noneCount, noneKey, toggleMedicalAnswer } from "./consultation-medical-answers";

const allergies = { title: "Allergies", items: ["Latex", "Adhesives"] };

test("None of the above clears the group's other ticks and leaves other groups alone", () => {
  const start = { Latex: true, Adhesives: true, "Smokes or vapes": true };
  const next = toggleMedicalAnswer(start, allergies, noneKey("Allergies"), true);
  assert.equal(next[noneKey("Allergies")], true);
  assert.equal(next["Latex"], false);
  assert.equal(next["Adhesives"], false);
  assert.equal(next["Smokes or vapes"], true);
});

test("None of the above is unticked when another box in the group is ticked", () => {
  const start = { [noneKey("Allergies")]: true, [noneKey("Lifestyle")]: true };
  const next = toggleMedicalAnswer(start, allergies, "Latex", true);
  assert.equal(next["Latex"], true);
  assert.equal(next[noneKey("Allergies")], false);
  assert.equal(next[noneKey("Lifestyle")], true);
});

test("None of the above is not counted as a flagged item", () => {
  const answers = { Latex: true, [noneKey("Lifestyle")]: true, Adhesives: false };
  assert.equal(flaggedCount(answers), 1);
  assert.equal(noneCount(answers), 1);
});
