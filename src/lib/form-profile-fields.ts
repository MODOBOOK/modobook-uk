/**
 * Which patient-profile detail a form question fills in.
 *
 * The database decides this when a form is submitted (medical_form_profile_field
 * and medical_form_contact_details); detectProfileField mirrors that wording
 * check so the form builder can show the practitioner what will happen.
 * Change both together.
 */
export const PROFILE_FIELDS = [
  { value: "full_name", label: "Full name" },
  { value: "first_name", label: "First name" },
  { value: "last_name", label: "Surname" },
  { value: "dob", label: "Date of birth" },
  { value: "phone", label: "Phone number" },
  { value: "email", label: "Email" },
  { value: "address", label: "Address (one box)" },
  { value: "address_line1", label: "Address line 1" },
  { value: "address_line2", label: "Address line 2" },
  { value: "city", label: "Town / city" },
  { value: "county", label: "County" },
  { value: "postcode", label: "Postcode" },
] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number]["value"];
/** What a question's own setting may hold: a detail, or "none" to keep the answer on the form only. */
export type ProfileFieldSetting = ProfileField | "none";
export type DetectedProfileField = ProfileField | "phone_or_email";

const VALUES = new Set<string>(PROFILE_FIELDS.map((f) => f.value));

export function isProfileField(value: unknown): value is ProfileField {
  return typeof value === "string" && VALUES.has(value);
}

export function isProfileFieldSetting(value: unknown): value is ProfileFieldSetting {
  return value === "none" || isProfileField(value);
}

export function profileFieldLabel(value: DetectedProfileField): string {
  if (value === "phone_or_email") return "Phone number or email";
  return PROFILE_FIELDS.find((f) => f.value === value)?.label ?? value;
}

const OTHER_PEOPLE =
  /\b(gp|doctor|doctors|surgery|practice|emergency|kin|clinic|practitioner|prescriber|pharmacy|guardian|parent|partner|witness|referrer|nurse|work|employer|business|company)\b/;

/** The detail a question's wording asks for, or null when its answer stays on the form only. */
export function detectProfileField(label: string | null | undefined): DetectedProfileField | null {
  const l = (label ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (!l || l.split(" ").length > 8) return null;
  if (OTHER_PEOPLE.test(l)) return null;
  if (/\b(email|e mail)\b/.test(l)) {
    return /\b(phone|mobile|telephone|tel|number)\b/.test(l) ? "phone_or_email" : "email";
  }
  if (/\b(phone|mobile|telephone|tel|cell|contact number|contact no)\b/.test(l)) return "phone";
  if (/\b(date of birth|dob|d o b|birth date|birthdate|birthday)\b/.test(l)) return "dob";
  if (/\baddress\b/.test(l)) {
    if (/\b(line 2|address 2|second line|line two)\b/.test(l)) return "address_line2";
    if (/\b(line 1|address 1|first line|line one)\b/.test(l)) return "address_line1";
    return "address";
  }
  if (/\b(postcode|post code|postal code|zip|eircode)\b/.test(l)) return "postcode";
  if (/^(town|city|town city|city town|town or city|city or town)$/.test(l)) return "city";
  if (l === "county") return "county";
  if (
    /^(your |patient |patients |patient s |client |clients |client s )?(full |legal )?name( of (the )?(patient|client))?$/.test(l) ||
    /^(first and last name|first name and last name|first name and surname|name and surname)$/.test(l)
  ) return "full_name";
  if (/^(your |patient |client )?(first|given) ?names?$/.test(l) || l === "forename") return "first_name";
  if (/^(your |patient |client )?(surname|last ?name|family ?name)$/.test(l)) return "last_name";
  return null;
}
