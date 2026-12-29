import type { SupabaseClient } from "@supabase/supabase-js";
import { OFFER_ENDED_MESSAGE, chainLimitedState, type LimitedCategory } from "./limited-category";

/**
 * Refuses a public booking for anything that sits in a limited-time category
 * whose end date has passed. Those categories are kept (archived) rather than
 * deleted, so their treatments still exist and direct links must be stopped here.
 * Treatments that are part of a selected package follow the package's category.
 */
export async function assertOfferStillOpen(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: SupabaseClient<any>,
  profileId: string,
  input: {
    treatmentIds?: (string | null | undefined)[];
    packageIds?: (string | null | undefined)[];
    /** Extra categories to check directly, e.g. a package builder's own category. */
    categoryIds?: (string | null | undefined)[];
  },
): Promise<void> {
  const packageIds = Array.from(new Set((input.packageIds ?? []).filter((v): v is string => !!v)));
  const categoryIds = new Set<string>((input.categoryIds ?? []).filter((v): v is string => !!v));
  const coveredByPackage = new Set<string>();

  if (packageIds.length) {
    const { data: pkgs, error } = await client
      .from("packages")
      .select("id, category_id, treatment_id, treatment_ids, builder_id, is_custom")
      .eq("profile_id", profileId)
      .in("id", packageIds);
    if (error) throw error;
    const builderIds = new Set<string>();
    for (const p of (pkgs ?? []) as Array<{
      category_id: string | null;
      treatment_id: string | null;
      treatment_ids: string[] | null;
      builder_id: string | null;
      is_custom: boolean | null;
    }>) {
      if (p.category_id) categoryIds.add(p.category_id);
      // A build-your-own package is made of the clinic's ordinary treatments,
      // so each one is still checked against its own category, plus the
      // builder's category. Ordinary packages follow only their own category.
      if (p.is_custom || p.builder_id) {
        if (p.builder_id) builderIds.add(p.builder_id);
        continue;
      }
      const ids = (p.treatment_ids ?? []).filter(Boolean);
      for (const id of ids.length ? ids : p.treatment_id ? [p.treatment_id] : []) coveredByPackage.add(id);
    }
    if (builderIds.size) {
      const { data: builders, error: bErr } = await client
        .from("package_builders")
        .select("id, category_id")
        .eq("profile_id", profileId)
        .in("id", [...builderIds]);
      if (bErr) throw bErr;
      for (const b of (builders ?? []) as Array<{ category_id: string | null }>) {
        if (b.category_id) categoryIds.add(b.category_id);
      }
    }
  }

  const treatmentIds = Array.from(
    new Set((input.treatmentIds ?? []).filter((v): v is string => !!v && !coveredByPackage.has(v))),
  );
  if (treatmentIds.length) {
    const { data: treats, error } = await client
      .from("treatments")
      .select("id, category_id")
      .eq("profile_id", profileId)
      .in("id", treatmentIds);
    if (error) throw error;
    for (const t of (treats ?? []) as Array<{ category_id: string | null }>) {
      if (t.category_id) categoryIds.add(t.category_id);
    }
  }
  if (categoryIds.size === 0) return;

  const { data: cats, error: cErr } = await client
    .from("treatment_categories")
    .select("id, parent_id, is_limited, limited_starts_at, limited_ends_at")
    .eq("profile_id", profileId)
    .eq("is_limited", true);
  if (cErr) throw cErr;
  const limited = (cats ?? []) as LimitedCategory[];
  if (limited.length === 0) return;

  // Ancestors that are not limited still need to be walked, so load the chain.
  const { data: chain, error: chErr } = await client
    .from("treatment_categories")
    .select("id, parent_id, is_limited, limited_starts_at, limited_ends_at")
    .eq("profile_id", profileId)
    .order("id", { ascending: true })
    .limit(5000);
  if (chErr) throw chErr;
  const all = (chain ?? []) as LimitedCategory[];
  const now = Date.now();
  for (const id of categoryIds) {
    if (chainLimitedState(all, id, now) === "ended") throw new Error(OFFER_ENDED_MESSAGE);
  }
}
