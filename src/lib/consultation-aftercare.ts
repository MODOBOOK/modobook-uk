// Aftercare forms attached to a consultation, and the email that sends them.
// A copy of each form's wording is kept on the consultation, so the record
// still shows what the patient was given if the form is edited later.

export type AftercareForm = { id: string; name: string; body: string };

export type AftercareEmailRecord = { sent_at: string; to: string; forms: string[] };

function decodeEntities(s: string) {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    const key = String(entity).toLowerCase();
    if (key.startsWith("#x")) {
      const code = Number.parseInt(key.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (key.startsWith("#")) {
      const code = Number.parseInt(key.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return named[key] ?? match;
  });
}

/** Aftercare wording as readable text, whatever markup it was saved with. */
export function plainAftercareText(value: string | null | undefined) {
  return decodeEntities(value ?? "")
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "• ")
    .replace(/<\/\s*(p|div|h[1-6]|li|ul|ol|section|article)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The forms attached to a consultation's treatment log, ignoring anything malformed. */
export function attachedAftercareForms(log: any): AftercareForm[] {
  const raw = Array.isArray(log?.aftercare_forms) ? log.aftercare_forms : [];
  return raw
    .filter((f: any) => f && typeof f.id === "string" && typeof f.name === "string")
    .map((f: any) => ({ id: f.id, name: f.name, body: typeof f.body === "string" ? f.body : "" }));
}

/** Attaches a form, or removes it when it is already attached. */
export function toggleAftercareForm(
  forms: AftercareForm[],
  template: { id: string; name: string; body_html?: string | null },
): AftercareForm[] {
  if (forms.some((f) => f.id === template.id)) return forms.filter((f) => f.id !== template.id);
  return [...forms, { id: template.id, name: template.name, body: plainAftercareText(template.body_html) }];
}

/** When and where the aftercare was last emailed, if it has been. */
export function aftercareEmailRecord(log: any): AftercareEmailRecord | null {
  const r = log?.aftercare_email;
  if (!r || typeof r.sent_at !== "string" || typeof r.to !== "string") return null;
  return { sent_at: r.sent_at, to: r.to, forms: Array.isArray(r.forms) ? r.forms.map(String) : [] };
}

/** The email text, or null when there is neither written advice nor a form to send. */
export function aftercareEmailBody(input: {
  patientName?: string | null;
  clinicName: string;
  advice?: string | null;
  forms: { name: string; body: string }[];
}): string | null {
  const advice = (input.advice ?? "").trim();
  const forms = input.forms
    .map((f) => ({ name: f.name.trim(), body: plainAftercareText(f.body) }))
    .filter((f) => f.body);
  if (!advice && !forms.length) return null;
  const firstName = (input.patientName ?? "").trim().split(/\s+/)[0] || "there";
  return [
    `Hi ${firstName},`,
    `Thank you for visiting ${input.clinicName}. Here is your aftercare.`,
    advice,
    ...forms.map((f) => (f.name ? `${f.name}\n${f.body}` : f.body)),
    "If you have any questions, please contact your practitioner.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
