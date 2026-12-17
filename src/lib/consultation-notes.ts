/** Notes a consultation contributes to the Notes list on the patient profile. */
export type ConsultationNotePart = { label: string; body: string };

function noteText(v: unknown): string {
  if (!v) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "object") {
    const notes = (v as { notes?: unknown }).notes;
    if (typeof notes === "string") return notes.trim();
  }
  return "";
}

export function consultationNoteParts(c: any): ConsultationNotePart[] {
  const parts: ConsultationNotePart[] = [
    { label: "Medical history notes", body: noteText(c?.medical) },
    { label: "Patient concerns", body: noteText(c?.concerns) },
    { label: "Clinical assessment", body: noteText(c?.assessment) },
    { label: "Treatment plan", body: noteText(c?.treatment_plan) },
    // Written in the Treatment stage's "Treatment notes" card.
    { label: "Treatment notes", body: noteText(c?.treatment_log) },
    { label: "Consultation notes", body: noteText(c?.notes) },
  ].filter((p) => p.body);

  const products = c?.treatment_log?.products;
  if (Array.isArray(products) && products.length) {
    const lines = products
      .map((p: any) => [p.treatment, p.product || p.name, p.area, p.quantity ? `x${p.quantity}` : null].filter(Boolean).join(" · "))
      .filter(Boolean);
    if (lines.length) parts.push({ label: "Products used", body: lines.join("\n") });
  }
  return parts;
}
