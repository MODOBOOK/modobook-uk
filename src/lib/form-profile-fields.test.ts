import { test } from "node:test";
import assert from "node:assert/strict";
import { detectProfileField, isProfileFieldSetting } from "./form-profile-fields";

// The same wording, checked against the database's medical_form_profile_field.
const CASES: Array<[string, string | null]> = [
  ["Full name", "full_name"],
  ["Name", "full_name"],
  ["Patient Full Name", "full_name"],
  ["Your name", "full_name"],
  ["Name of patient", "full_name"],
  ["First name", "first_name"],
  ["Surname", "last_name"],
  ["Email Address", "email"],
  ["E-mail", "email"],
  ["Phone Number", "phone"],
  ["Mobile number", "phone"],
  ["Contact number", "phone"],
  ["Telephone", "phone"],
  ["Phone or email", "phone_or_email"],
  ["DOB", "dob"],
  ["Date of Birth ", "dob"],
  ["D.O.B", "dob"],
  ["Patient date of birth", "dob"],
  ["Address", "address"],
  ["Home address inc post code", "address"],
  ["Address & Postcode", "address"],
  ["Address line 1", "address_line1"],
  ["Address Line 2", "address_line2"],
  ["Post code", "postcode"],
  ["Postcode", "postcode"],
  ["Town/City", "city"],
  ["County", "county"],
];

const NOT_THE_PATIENT = [
  "Printed name",
  "Middle name",
  "Clinic email address",
  "Next of kin contact number",
  "Emergency contact name & number",
  "GP name",
  "GP surgery address",
  "Full name of the requesting practitioner",
  "Ethnicity",
  "Is there a particular date you wish to have your treatment completed by e.g. Christmas, a birthday, wedding / event. If so please provide date details",
  "",
];

for (const [label, expected] of CASES) {
  test(`"${label}" fills ${expected}`, () => {
    assert.equal(detectProfileField(label), expected);
  });
}

for (const label of NOT_THE_PATIENT) {
  test(`"${label.slice(0, 50)}" stays on the form only`, () => {
    assert.equal(detectProfileField(label), null);
  });
}

test("a question's own setting is a patient detail or none, and nothing else", () => {
  assert.equal(isProfileFieldSetting("postcode"), true);
  assert.equal(isProfileFieldSetting("none"), true);
  assert.equal(isProfileFieldSetting("phone_or_email"), false);
  assert.equal(isProfileFieldSetting("gp_name"), false);
  assert.equal(isProfileFieldSetting(undefined), false);
});
