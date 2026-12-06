import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { shouldSpellCheckInput } from "./spellcheck";

describe("input spellcheck", () => {
  test("a plain text field asks the browser to underline misspellings", () => {
    assert.equal(shouldSpellCheckInput("text"), true);
  });
  test("a field with no type at all is treated as text", () => {
    assert.equal(shouldSpellCheckInput(undefined), true);
  });
  test("the type is matched without regard to case", () => {
    assert.equal(shouldSpellCheckInput("TEXT"), true);
    assert.equal(shouldSpellCheckInput("PASSWORD"), false);
  });
  test("fields where a red underline would be noise are left alone", () => {
    for (const type of ["password", "number", "email", "tel", "date", "datetime-local", "checkbox", "radio", "file", "color", "range"]) {
      assert.equal(shouldSpellCheckInput(type), false, type);
    }
  });
  test("free-text types that are not on the exclusion list still spellcheck", () => {
    assert.equal(shouldSpellCheckInput("textarea"), true);
  });
});