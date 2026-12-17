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

export type ConsultationDiagram = { label: string; body: string; face_map: { pins: any[]; strokes: any[]; bg?: string; bgUrl?: string | null } };

/**
 * The Treatment stage's face map, for the patient's Notes list. Only a
 * completed consultation contributes it, so a half-drawn map on a
 * consultation still in progress never reaches the patient profile.
 */
export function consultationDiagram(c: any): ConsultationDiagram | null {
  if (c?.status !== "completed") return null;
  const raw = c?.treatment_log?.face_map;
  if (!raw || typeof raw !== "object") return null;
  const pins: any[] = Array.isArray(raw) ? raw : Array.isArray(raw.pins) ? raw.pins : [];
  const strokes: any[] = !Array.isArray(raw) && Array.isArray(raw.strokes) ? raw.strokes : [];
  if (pins.length + strokes.length === 0) return null;

  // Worded summary of the marks, so the note still says something where the
  // drawing cannot be shown (search, PDF).
  const groups = new Map<string, number>();
  for (const p of pins) {
    const name = [p?.product || p?.label, p?.amount].filter((v) => typeof v === "string" && v.trim()).join(" · ");
    if (name) groups.set(name, (groups.get(name) ?? 0) + 1);
  }
  const lines = [...groups].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name));
  const marks = pins.length + strokes.length;
  const body = lines.length ? lines.join("\n") : `${marks} ${marks === 1 ? "mark" : "marks"} on the face map`;

  return {
    label: "Treatment diagram",
    body,
    face_map: Array.isArray(raw) ? { pins, strokes, bg: "realistic" } : { ...raw, pins, strokes },
  };
}
