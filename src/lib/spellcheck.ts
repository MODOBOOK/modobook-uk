// Browsers only underline misspellings when spellcheck is turned on for the
// field, and their own default differs by element and input type. Free-text
// fields should always ask for it; fields where a red underline would only be
// noise (a password, a phone number, a date or colour picker) should not.
const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "date",
  "datetime-local",
  "email",
  "file",
  "hidden",
  "month",
  "number",
  "password",
  "radio",
  "range",
  "reset",
  "search",
  "submit",
  "tel",
  "time",
  "url",
  "week",
]);

export function shouldSpellCheckInput(type: string | undefined): boolean {
  return !NON_TEXT_INPUT_TYPES.has((type ?? "text").toLowerCase());
}