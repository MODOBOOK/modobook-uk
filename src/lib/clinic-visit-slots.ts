/**
 * Which start times are still open on a prescriber clinic day.
 *
 * A clinic day is a fixed window with a number of places. The browser (what
 * patients are offered) and the server (what a booking is allowed to take)
 * both decide with this one calculation, so they can never disagree.
 *
 *  - Places are taken only by bookings made for that clinic day.
 *  - Blocked time (time off, holidays) never closes a visit made up only of
 *    prescribing-clinic treatments: the prescriber is a separate person from
 *    the clinic's own team, so their clinic runs whoever else is away.
 *  - When the visit also includes an ordinary treatment, the team's diary
 *    matters again: a clinic-wide block closes the time for everyone, and one
 *    practitioner being busy or off closes it only for a patient who chose
 *    that practitioner. With "no preference" the time stays open while at
 *    least one practitioner who can take it is free.
 */
export type ClinicDayBusy = {
  /** Minutes from midnight. */
  start: number;
  end: number;
  practitionerId: string | null;
  /** "clinic" = a booking for this clinic day; otherwise something else in the diary. */
  kind: "clinic" | "appointment" | "block";
};

export type ClinicDayGrid = { times: number[]; step: number; perTime: number };

/** Start times on a tidy five-minute grid, and how many people may share each. */
export function clinicDayGrid(startMin: number, endMin: number, capacity: number): ClinicDayGrid {
  const span = Math.max(0, endMin - startMin);
  const count = Math.max(1, Math.floor(capacity) || 1);
  const rawStep = count > 1 ? span / count : span;
  const step = Math.max(5, Math.floor(rawStep / 5) * 5);
  const times: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = startMin + step * i;
    if (t >= endMin && i > 0) break;
    times.push(t);
  }
  // A short window with many places has fewer start times than places, so
  // more than one person shares a time rather than places silently vanishing.
  const perTime = Math.max(1, Math.ceil(count / Math.max(1, times.length)));
  return { times, step, perTime };
}

export function clinicDayOpenTimes(args: {
  startMin: number;
  endMin: number;
  capacity: number;
  busy: ClinicDayBusy[];
  /** The practitioner the patient picked, or null for "no preference". */
  chosenPractitionerId: string | null;
  /** Practitioners who could take the booking when there is no preference. */
  practitionerIds: string[];
  /** Length of everything being booked in this visit. */
  totalDuration: number;
  /** True when every treatment in the visit is a prescribing-clinic one. */
  clinicOnly: boolean;
}): number[] {
  const { times, step, perTime } = clinicDayGrid(args.startMin, args.endMin, args.capacity);
  const places = Math.max(1, Math.floor(args.capacity) || 1);
  const clinic = args.busy.filter(
    (b) => b.kind === "clinic" && b.start >= args.startMin && b.start < args.endMin,
  );
  if (clinic.length >= places) return [];
  const others = args.busy.filter(
    (b) => b.kind !== "clinic" && !(args.clinicOnly && b.kind === "block"),
  );
  const hold = Math.max(1, Math.min(Math.round(step) || 1, args.totalDuration || 1));
  const team = Array.from(new Set(args.practitionerIds));

  return times.filter((t) => {
    if (clinic.filter((b) => b.start >= t && b.start < t + step).length >= perTime) return false;
    const clashing = others.filter((b) => t < b.end && t + hold > b.start);
    if (clashing.length === 0) return true;
    // Anything with no practitioner on it belongs to the whole clinic.
    if (clashing.some((b) => !b.practitionerId)) return false;
    if (args.chosenPractitionerId) {
      return !clashing.some((b) => b.practitionerId === args.chosenPractitionerId);
    }
    // No team to choose between: one diary, so anything in it takes the time.
    if (team.length === 0) return false;
    return team.some((id) => !clashing.some((b) => b.practitionerId === id));
  });
}
