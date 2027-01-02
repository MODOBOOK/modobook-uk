/**
 * Server-side check that a start time on a prescriber clinic day is still
 * open. Uses the same calculation patients were shown (clinic-visit-slots.ts)
 * so an offered time is never refused, and a closed one is never accepted.
 */
import { clinicDayOpenTimes, type ClinicDayBusy } from "./clinic-visit-slots";
import { eligiblePractitionerIds } from "./practitioner-assign.server";

const toMin = (t: string | null | undefined) => {
  const [h, m] = String(t ?? "").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

export async function clinicVisitStartOpen(args: {
  admin: any;
  /** Client used for the team lookup (same one the booking uses). */
  sb: any;
  profileId: string;
  date: string;
  startTime: string;
  locationId?: string | null;
  practitionerId?: string | null;
  /** The clinic-day lines of the booking. */
  lines: { treatmentId: string; clinicVisitId: string }[];
  /** Every treatment in the booking — decides who could take it. */
  treatmentIds: string[];
  totalDuration: number;
  /** Our own freshly written rows, ignored on the re-check after saving. */
  excludeIds?: string[];
}): Promise<boolean> {
  const visitIds = Array.from(new Set(args.lines.map((l) => l.clinicVisitId)));
  if (visitIds.length === 0) return true;
  const { data: visitRows } = await args.admin
    .from("prescriber_clinic_visits")
    .select("id, practitioner_profile_id, visit_date, start_time, end_time, capacity, status, location_id")
    .in("id", visitIds);
  const visits = (visitRows ?? []) as Array<{
    id: string; practitioner_profile_id: string; visit_date: string; start_time: string;
    end_time: string; capacity: number | null; status: string | null; location_id: string | null;
  }>;
  if (visits.length !== visitIds.length) return false;
  for (const v of visits) {
    if (v.practitioner_profile_id !== args.profileId) return false;
    if (v.status !== "scheduled" || v.visit_date !== args.date) return false;
    if (v.location_id && args.locationId && v.location_id !== args.locationId) return false;
  }
  // Several prescribers on one day: the part of the day they share.
  const startMin = Math.max(...visits.map((v) => toMin(v.start_time)));
  const endMin = Math.min(...visits.map((v) => toMin(v.end_time)));
  if (startMin >= endMin) return false;
  const capacity = Math.max(1, Math.min(...visits.map((v) => Number(v.capacity ?? 0) || 1)));

  // Which of the booked treatments really are prescribing-clinic ones is read
  // from the clinic's own services — a clinic day attached to an ordinary
  // treatment by the caller must not borrow the clinic day's rules.
  const { data: treatmentRows } = await args.admin
    .from("treatments")
    .select("id, requires_prescriber, prescriber_routing")
    .eq("profile_id", args.profileId)
    .in("id", args.treatmentIds.length ? args.treatmentIds : args.lines.map((l) => l.treatmentId));
  const realClinicTreatments = new Set(
    ((treatmentRows ?? []) as Array<{ id: string; requires_prescriber: boolean | null; prescriber_routing: string | null }>)
      .filter((t) => t.requires_prescriber === true && t.prescriber_routing === "clinic_visit")
      .map((t) => t.id),
  );
  if (args.lines.some((l) => !realClinicTreatments.has(l.treatmentId))) return false;

  const [{ data: profileRow }, { data: apptRows }, { data: blockRows }] = await Promise.all([
    args.admin
      .from("profiles")
      .select("booking_buffer_before_minutes,booking_buffer_after_minutes")
      .eq("id", args.profileId)
      .maybeSingle(),
    args.admin
      .from("appointments")
      .select("id,start_time,end_time,location_id,practitioner_id,status,payment_status,payment_hold_expires_at,treatment_id,clinic_visit_id")
      .eq("profile_id", args.profileId)
      .eq("scheduled_date", args.date)
      .neq("status", "cancelled"),
    args.admin
      .from("blocked_times")
      .select("start_time,end_time,location_id,practitioner_id")
      .eq("profile_id", args.profileId)
      .eq("date", args.date),
  ]);
  const bufferBefore = Number(profileRow?.booking_buffer_before_minutes ?? 0);
  const bufferAfter = Number(profileRow?.booking_buffer_after_minutes ?? 0);
  const pid = args.practitionerId ?? null;
  const mine = (rowPract: string | null | undefined) => !pid || !rowPract || rowPract === pid;
  const here = (loc: string | null | undefined) => !loc || !args.locationId || loc === args.locationId;
  const exclude = new Set(args.excludeIds ?? []);
  const clinicTreatments = new Set(args.lines.map((l) => l.treatmentId));
  const now = Date.now();

  const busy: ClinicDayBusy[] = [];
  for (const a of (apptRows ?? []) as any[]) {
    if (exclude.has(a.id) || !here(a.location_id)) continue;
    // An unpaid booking whose checkout hold ran out no longer takes a place.
    if (
      a.payment_hold_expires_at &&
      a.payment_status !== "paid" &&
      a.status === "pending" &&
      new Date(a.payment_hold_expires_at).getTime() <= now
    ) continue;
    const start = toMin(a.start_time);
    const forThisClinic =
      (a.clinic_visit_id && visitIds.includes(a.clinic_visit_id)) ||
      (a.treatment_id && clinicTreatments.has(a.treatment_id) && start >= startMin && start < endMin);
    if (forThisClinic) {
      busy.push({ start, end: toMin(a.end_time), practitionerId: a.practitioner_id ?? null, kind: "clinic" });
    } else if (mine(a.practitioner_id)) {
      busy.push({
        start: start - bufferBefore,
        end: toMin(a.end_time) + bufferAfter,
        practitionerId: a.practitioner_id ?? null,
        kind: "appointment",
      });
    }
  }
  for (const b of (blockRows ?? []) as any[]) {
    if (!here(b.location_id) || !mine(b.practitioner_id)) continue;
    busy.push({ start: toMin(b.start_time), end: toMin(b.end_time), practitionerId: b.practitioner_id ?? null, kind: "block" });
  }

  const team = pid ? null : await eligiblePractitionerIds(args.sb, args.profileId, null, args.treatmentIds);
  const open = clinicDayOpenTimes({
    startMin,
    endMin,
    capacity,
    busy,
    chosenPractitionerId: pid,
    practitionerIds: team ? Array.from(team) : [],
    totalDuration: args.totalDuration,
    // Decided from the booking itself, never from what the browser claims.
    clinicOnly: args.treatmentIds.length > 0 && args.treatmentIds.every((t) => realClinicTreatments.has(t)),
  });
  return open.includes(toMin(args.startTime));
}
