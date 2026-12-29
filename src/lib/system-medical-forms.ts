/** Rules for the shared (system) medical forms that every clinic can use. */

export type SystemFormUsage = { treatments: number; submissions: number };

/**
 * A system form may only be deleted when nothing depends on it: deleting one
 * also removes every patient answer and treatment link recorded against it.
 */
export function canDeleteSystemForm(usage: SystemFormUsage): boolean {
  return usage.treatments === 0 && usage.submissions === 0;
}

/** True when a saved form uses the step-based layout the form builder edits. */
export function isEditableFormSchema(schema: unknown): boolean {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) return false;
  const steps = (schema as { steps?: unknown }).steps;
  return Array.isArray(steps) && steps.length > 0;
}
