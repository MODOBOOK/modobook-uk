// The consultation now has three stages. Records saved by the earlier
// eight-step version keep their stored step number, so stages are saved
// using the old numbers they correspond to and read back through this map.

export const CONSULTATION_STAGES = [
  { n: 1, label: "Consultation" },
  { n: 2, label: "Treatment" },
  { n: 3, label: "Aftercare" },
] as const;

export const CONSULTATION_STAGE_COUNT = CONSULTATION_STAGES.length;

/** Stage (1-3) for a stored step number (1-8). */
export function consultationStage(storedStep: number | null | undefined): number {
  const n = Number(storedStep ?? 1);
  if (n === 7) return 2;
  if (n === 6 || n >= 8) return 3;
  return 1;
}

/** Step number to store for a stage, unambiguous against older records. */
export function storedStepForStage(stage: number): number {
  if (stage >= 3) return 8;
  if (stage === 2) return 7;
  return 1;
}

/** True when an older consultation holds an invoice that must stay visible. */
export function hasInvoiceRecord(invoice: unknown): boolean {
  if (!invoice || typeof invoice !== "object") return false;
  const inv = invoice as Record<string, unknown>;
  if (Number(inv["amount"] ?? 0) > 0) return true;
  if (inv["payment_link"] || inv["status"] || inv["paid_at"]) return true;
  if (typeof inv["notes"] === "string" && inv["notes"].trim()) return true;
  if (typeof inv["email"] === "string" && inv["email"].trim()) return true;
  if (inv["include_fees"] === false) return true;
  const items = inv["items"];
  if (Array.isArray(items)) {
    return items.some((it) => {
      const row = (it ?? {}) as Record<string, unknown>;
      const description = typeof row["description"] === "string" ? row["description"].trim() : "";
      return Boolean(description) || Number(row["unitPrice"] ?? 0) > 0;
    });
  }
  return false;
}
