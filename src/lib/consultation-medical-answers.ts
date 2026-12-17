// Tick-box answers in a consultation's medical history are stored as one
// flat map of label -> ticked. Each group also has a "None of the above"
// box, stored under the group's title so groups never share a key.

export const NONE_OF_THE_ABOVE = "None of the above";

export type MedicalAnswers = Record<string, boolean>;

/** Key under which a group's "None of the above" tick is stored. */
export function noneKey(sectionTitle: string): string {
  return `${sectionTitle}: ${NONE_OF_THE_ABOVE}`;
}

export function isNoneKey(key: string): boolean {
  return key.endsWith(`: ${NONE_OF_THE_ABOVE}`);
}

/**
 * Ticks or unticks one box. "None of the above" and the group's other boxes
 * cannot be ticked together: ticking one side clears the other.
 */
export function toggleMedicalAnswer(
  answers: MedicalAnswers,
  section: { title: string; items: readonly string[] },
  key: string,
  ticked: boolean,
): MedicalAnswers {
  const none = noneKey(section.title);
  const next: MedicalAnswers = { ...answers, [key]: ticked };
  if (!ticked) return next;
  if (key === none) {
    for (const item of section.items) next[item] = false;
  } else if (next[none]) {
    next[none] = false;
  }
  return next;
}

/** Ticked boxes that flag something, leaving out "None of the above". */
export function flaggedCount(answers: MedicalAnswers | null | undefined): number {
  return Object.entries(answers ?? {}).filter(([k, v]) => v === true && !isNoneKey(k)).length;
}

/** Groups answered with "None of the above". */
export function noneCount(answers: MedicalAnswers | null | undefined): number {
  return Object.entries(answers ?? {}).filter(([k, v]) => v === true && isNoneKey(k)).length;
}
