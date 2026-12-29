// Limited-time categories: one place that decides whether a category's offer
// window is running. An ended category is archived — hidden from patients and
// refused at booking — but never deleted.

export type LimitedCategory = {
  id: string;
  parent_id?: string | null;
  is_limited?: boolean | null;
  limited_starts_at?: string | null;
  limited_ends_at?: string | null;
};

/**
 * none        — not a limited-time category
 * unscheduled — limited, but no start or end date yet (not public)
 * upcoming    — limited, start date still ahead
 * live        — limited and running
 * ended       — limited and past its end date (archived)
 */
export type LimitedState = "none" | "unscheduled" | "upcoming" | "live" | "ended";

export const OFFER_ENDED_MESSAGE = "This offer has ended and can no longer be booked online.";

function toMs(v: string | null | undefined): number | null {
  if (!v) return null;
  const ms = new Date(v).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function limitedState(c: LimitedCategory | null | undefined, now: number): LimitedState {
  if (!c || !c.is_limited) return "none";
  const starts = toMs(c.limited_starts_at);
  const ends = toMs(c.limited_ends_at);
  if (starts == null && ends == null) return "unscheduled";
  if (ends != null && now >= ends) return "ended";
  if (starts != null && now < starts) return "upcoming";
  return "live";
}

const RANK: Record<LimitedState, number> = { none: 0, live: 1, upcoming: 2, unscheduled: 3, ended: 4 };

/** The most restrictive state of a category and every category above it. */
export function chainLimitedState(
  categories: readonly LimitedCategory[],
  categoryId: string | null | undefined,
  now: number,
): LimitedState {
  let worst: LimitedState = "none";
  const seen = new Set<string>();
  let id = categoryId ?? null;
  while (id && !seen.has(id)) {
    seen.add(id);
    const current = id;
    const c = categories.find((x) => x.id === current);
    if (!c) break;
    const s = limitedState(c, now);
    if (RANK[s] > RANK[worst]) worst = s;
    id = c.parent_id ?? null;
  }
  return worst;
}

/** Patients may see and book a category only when nothing in its chain is closed. */
export function isCategoryOpenToPatients(
  categories: readonly LimitedCategory[],
  categoryId: string | null | undefined,
  now: number,
): boolean {
  const s = chainLimitedState(categories, categoryId, now);
  return s === "none" || s === "live";
}

/** Expired limited-time categories are kept, and shown to the clinic as archived. */
export function isArchivedCategory(c: LimitedCategory | null | undefined, now: number): boolean {
  return limitedState(c, now) === "ended";
}
