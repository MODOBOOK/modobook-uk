import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { enforceServicePaymentChoice, hasServicePaymentOverride, servicePaymentDueCents, type ServicePaymentLine } from "./service-payment";
import { platformFeeCents } from "@/lib/platform-fee";
import { bookingFitsGap } from "@/lib/booking-duration";
import { isFullName, cleanPatientName, FULL_NAME_MESSAGE } from "@/lib/patient-name";
import { eligiblePractitionerIds, resolveBookingPractitioner } from "./practitioner-assign.server";

async function assertPublicPaymentAccess(sb: ReturnType<typeof publicClient>, profileId: string) {
  const { data: allowed, error } = await sb.rpc("public_booking_payment_access", { _profile_id: profileId });
  if (error) throw error;
  if (allowed !== true) throw new Error("Online booking is temporarily unavailable. Please contact the clinic directly.");
}

export const getPublicBookingPaymentAccess = createServerFn({ method: "GET" })
  .inputValidator((input: { profileId: string }) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.profileId)) throw new Error("Invalid clinic");
    return input;
  })
  .handler(async ({ data }) => {
    const { data: allowed, error } = await publicClient().rpc("public_booking_payment_access", { _profile_id: data.profileId });
    if (error) throw error;
    return allowed === true;
  });

function publicClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

// Walks the category chain for the given category ids and returns the latest
// future `coming_soon_at` date (YYYY-MM-DD) found, or null if none are in the future.
async function computeBookableFrom(
  sb: ReturnType<typeof publicClient>,
  profileId: string,
  startCategoryIds: (string | null | undefined)[],
): Promise<string | null> {
  const seen = new Set<string>();
  const queue = startCategoryIds.filter((id): id is string => !!id);
  let latest: string | null = null;
  const todayIso = new Date().toISOString().slice(0, 10);
  while (queue.length) {
    const batch = queue.splice(0, queue.length).filter((id) => !seen.has(id));
    batch.forEach((id) => seen.add(id));
    if (batch.length === 0) break;
    const { data: cats } = await sb
      .from("treatment_categories")
      .select("id, parent_id, coming_soon_at, is_limited, limited_starts_at")
      .eq("profile_id", profileId)
      .in("id", batch);
    for (const c of cats ?? []) {
      const row = c as { coming_soon_at: string | null; is_limited?: boolean | null; limited_starts_at?: string | null };
      for (const d of [row.coming_soon_at, row.is_limited ? row.limited_starts_at : null]) {
        if (!d) continue;
        const iso = d.slice(0, 10);
        if (iso > todayIso && (!latest || iso > latest)) latest = iso;
      }
      const pid = (c as { parent_id: string | null }).parent_id;
      if (pid && !seen.has(pid)) queue.push(pid);
    }
  }
  return latest;
}

export const getBookingContext = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string; treatmentId: string }) => input)
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: profile, error: pErr } = await sb
      .rpc("get_public_profile_by_slug", { p_slug: data.slug.toLowerCase() })
      .single();
    if (pErr) throw pErr;
    if (!profile) throw new Error("Clinic not found");
    await assertPublicPaymentAccess(sb, profile.id);

    const { data: treatment, error: tErr } = await sb
      .from("treatments")
      .select("*")
      .eq("id", data.treatmentId)
      .eq("profile_id", profile.id)
      .eq("active", true)
      .maybeSingle();
    if (tErr) throw tErr;
    if (!treatment) throw new Error("Treatment not found");
    {
      // Ended limited-time categories are archived, not deleted: stop direct links.
      const { assertOfferStillOpen } = await import("./limited-category.server");
      await assertOfferStillOpen(sb, profile.id, { treatmentIds: [data.treatmentId] });
    }

    const { data: locations } = await sb
      .from("locations")
      .select("id, profile_id, name, address_line1, address_line2, city, postcode, country, is_primary, display_order, active, created_at, updated_at, image_url, coming_soon, coming_soon_label")
      .eq("profile_id", profile.id)
      .eq("active", true)
      .eq("is_public", true)
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("is_primary", { ascending: false });
    // "Coming soon" locations are announced on the clinic page but not bookable.
    const bookableLocations = (locations ?? []).filter(
      (l) => !(l as { coming_soon?: boolean | null }).coming_soon,
    );

    const { data: rules } = await sb
      .from("availability_rules")
      .select("*")
      .eq("profile_id", profile.id);
    const { data: anchorRes } = await sb.rpc("get_rota_anchor", { p_profile_id: profile.id });
    const rotaAnchor = (anchorRes as string | null) ?? null;


    const { data: theme } = await sb
      .from("clinic_theme")
      .select("*")
      .eq("profile_id", profile.id)
      .maybeSingle();

    const today = new Date().toISOString().slice(0, 10);
    const { data: modelSlots } = await sb
      .from("model_slots")
      .select("id, treatment_id, location_id, slot_date, start_time, end_time, price_mode, price_value, notes, booked_appointment_id, active")
      .eq("profile_id", profile.id)
      .eq("treatment_id", data.treatmentId)
      .eq("active", true)
      .is("booked_appointment_id", null)
      .gte("slot_date", today)
      .order("slot_date", { ascending: true })
      .order("start_time", { ascending: true });

    const bookableFrom = await computeBookableFrom(sb, profile.id, [
      (treatment as { category_id: string | null }).category_id,
    ]);

    // Per-team-member price overrides, so a chosen practitioner's own price
    // for this service shows on the booking page and at checkout.
    const { data: practTreatRows } = await sb
      .from("practitioner_treatments")
      .select("practitioner_id, treatment_id, price_cents")
      .eq("profile_id", profile.id);

    const settings = await loadBookingSettings(profile.id, profile as Record<string, unknown>);

    return {
      profileId: profile.id,
      clinicName: profile.clinic_name,
      treatment,
      locations: bookableLocations,
      rules: rules ?? [],
      theme: theme ?? null,
      brandColor: (profile as { brand_color?: string | null }).brand_color ?? null,
      modelSlots: (() => {
        const now = new Date();
        const todayStr = now.toISOString().slice(0, 10);
        return (modelSlots ?? []).filter((s: any) => {
          if (!s.slot_date) return true;
          if (s.slot_date > todayStr) return true;
          if (s.slot_date < todayStr) return false;
          const timeStr = s.end_time || s.start_time;
          if (!timeStr) return true;
          return new Date(`${s.slot_date}T${timeStr}`).getTime() > now.getTime();
        });
      })(),
      bookableFrom,
      settings,
      rotaAnchor,
      practitionerTreatments: practTreatRows ?? [],
      // Per-team-member minimum notice (null = use the clinic-wide setting).
      practitionerNotice:
        (
          await sb
            .from("practitioners")
            .select("id, name, active, booking_min_notice_hours")
            .eq("profile_id", profile.id)
        ).data ?? [],
      // Whether patients must pick a practitioner (the booking page shows a
      // picker if the choice from the clinic page didn't come through).
      practitionerSelectionMode:
        ((profile as { practitioner_selection_mode?: string | null }).practitioner_selection_mode ?? "optional") as
          | "required"
          | "optional"
          | "first_available",
    };
  });


export type PublicBookingSettings = {
  booking_min_notice_hours: number;
  booking_max_lead_days: number;
  booking_buffer_before_minutes: number;
  booking_buffer_after_minutes: number;
  booking_daily_cap: number | null;
  payment_card_full_enabled: boolean;
  payment_deposit_enabled: boolean;
  payment_klarna_enabled: boolean;
  payment_clearpay_enabled: boolean;
  payment_pass_fees_to_customer: boolean;
  allow_pay_in_clinic: boolean;
  show_prices_on_booking: boolean;
  require_account_to_book: boolean;
  require_phone: boolean;
  require_dob: boolean;
  require_address: boolean;
  auto_confirm_bookings: boolean;
  booking_smart_times_enabled: boolean;
};

function extractBookingSettings(p: Record<string, unknown>): PublicBookingSettings {
  const num = (k: string, d: number) => (typeof p[k] === "number" ? (p[k] as number) : d);
  const numN = (k: string) => (typeof p[k] === "number" ? (p[k] as number) : null);
  const bo = (k: string, d: boolean) => (typeof p[k] === "boolean" ? (p[k] as boolean) : d);
  return {
    booking_min_notice_hours: num("booking_min_notice_hours", 0),
    booking_max_lead_days: num("booking_max_lead_days", 90),
    booking_buffer_before_minutes: num("booking_buffer_before_minutes", 0),
    booking_buffer_after_minutes: num("booking_buffer_after_minutes", 0),
    booking_daily_cap: numN("booking_daily_cap"),
    payment_card_full_enabled: bo("payment_card_full_enabled", true),
    payment_deposit_enabled: bo("payment_deposit_enabled", false),
    payment_klarna_enabled: bo("payment_klarna_enabled", false),
    payment_clearpay_enabled: bo("payment_clearpay_enabled", false),
    payment_pass_fees_to_customer: bo("payment_pass_fees_to_customer", false),
    allow_pay_in_clinic: bo("allow_pay_in_clinic", true),
    show_prices_on_booking: bo("show_prices_on_booking", true),
    require_account_to_book: bo("require_account_to_book", false),
    require_phone: bo("require_phone", true),
    require_dob: bo("require_dob", true),
    require_address: bo("require_address", true),
    auto_confirm_bookings: bo("auto_confirm_bookings", true),
    booking_smart_times_enabled: bo("booking_smart_times_enabled", false),
  };
}

/**
 * The public profile lookup only returns display fields, so booking rules such
 * as how far ahead patients may book were silently falling back to defaults.
 * Read the real values with the admin client and merge them in.
 */
async function loadBookingSettings(
  profileId: string,
  base: Record<string, unknown>,
): Promise<PublicBookingSettings> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("profiles")
      .select(
        "booking_min_notice_hours,booking_max_lead_days,booking_buffer_before_minutes,booking_buffer_after_minutes,booking_daily_cap,payment_card_full_enabled,payment_deposit_enabled,payment_klarna_enabled,payment_clearpay_enabled,payment_pass_fees_to_customer,allow_pay_in_clinic,show_prices_on_booking,require_account_to_book,require_phone,require_dob,require_address,auto_confirm_bookings,booking_smart_times_enabled",
      )
      .eq("id", profileId)
      .maybeSingle();
    if (row) {
      const merged: Record<string, unknown> = { ...base };
      for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
        if (v !== null && v !== undefined) merged[k] = v;
      }
      return extractBookingSettings(merged);
    }
  } catch (e) {
    console.error("[loadBookingSettings] failed", e);
  }
  return extractBookingSettings(base);
}


export const getMultiBookingContext = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string; treatmentIds: string[]; packageIds?: string[] }) => input)
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: profile, error: pErr } = await sb
      .rpc("get_public_profile_by_slug", { p_slug: data.slug.toLowerCase() })
      .single();
    if (pErr) throw pErr;
    if (!profile) throw new Error("Clinic not found");
    await assertPublicPaymentAccess(sb, profile.id);

    // Load selected packages first so we can auto-include their first treatment
    const packageIds = (data.packageIds ?? []).filter(Boolean);
    let packagesRows: Array<Record<string, unknown>> = [];
    if (packageIds.length > 0) {
      // Use admin client: custom "build your own" packages are created inactive
      // and are therefore invisible to the anon (RLS) client.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: pkgs } = await supabaseAdmin
        .from("packages")
        .select("*")
        .in("id", packageIds)
        .eq("profile_id", profile.id);
      packagesRows = (pkgs ?? []) as Array<Record<string, unknown>>;
    }

    {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { assertOfferStillOpen } = await import("./limited-category.server");
      await assertOfferStillOpen(supabaseAdmin, profile.id, {
        treatmentIds: data.treatmentIds ?? [],
        packageIds,
      });
    }

    const pkgAllTreatmentIds = packagesRows
      .flatMap((p) => {
        const ids = (p.treatment_ids as string[] | null) ?? [];
        const single = p.treatment_id as string | null;
        return ids.length ? ids : single ? [single] : [];
      })
      .filter((v): v is string => Boolean(v));

    const treatmentIds = Array.from(new Set([...(data.treatmentIds ?? []), ...pkgAllTreatmentIds]));


    const treatmentsRes = await sb
      .from("treatments")
      .select("*")
      .in("id", treatmentIds.length > 0 ? treatmentIds : ["00000000-0000-0000-0000-000000000000"])
      .eq("profile_id", profile.id)
      .eq("active", true);
    if (treatmentsRes.error) throw treatmentsRes.error;
    const treatments = treatmentsRes.data ?? [];

    const { data: locations } = await sb
      .from("locations")
      .select("id, profile_id, name, address_line1, address_line2, city, postcode, country, is_primary, display_order, active, created_at, updated_at, image_url, coming_soon, coming_soon_label")
      .eq("profile_id", profile.id)
      .eq("active", true)
      .eq("is_public", true)
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("is_primary", { ascending: false });
    // "Coming soon" locations are announced on the clinic page but not bookable.
    const bookableLocations = (locations ?? []).filter(
      (l) => !(l as { coming_soon?: boolean | null }).coming_soon,
    );

    const { data: rules } = await sb
      .from("availability_rules")
      .select("*")
      .eq("profile_id", profile.id);
    const { data: anchorRes2 } = await sb.rpc("get_rota_anchor", { p_profile_id: profile.id });
    const rotaAnchor = (anchorRes2 as string | null) ?? null;


    const { data: theme } = await sb
      .from("clinic_theme")
      .select("*")
      .eq("profile_id", profile.id)
      .maybeSingle();

    const pricingRes = await sb
      .from("treatment_location_pricing")
      .select("*")
      .in("treatment_id", treatmentIds.length > 0 ? treatmentIds : ["00000000-0000-0000-0000-000000000000"]);
    const pricing = pricingRes.data ?? [];

    // Per-team-member price overrides for the selected services.
    const practTreatRes = await sb
      .from("practitioner_treatments")
      .select("practitioner_id, treatment_id, price_cents")
      .eq("profile_id", profile.id);
    const practitionerTreatments = practTreatRes.data ?? [];

    const bookableFrom = await computeBookableFrom(
      sb,
      profile.id,
      (treatments ?? []).map((t) => (t as { category_id: string | null }).category_id),
    );

    // Build lightweight package summaries with resolved first treatment id + expiry
    const selectedPackages = packagesRows.map((p) => {
      const ids = (p.treatment_ids as string[] | null) ?? [];
      const single = p.treatment_id as string | null;
      const allTreatmentIds = (ids.length ? ids : single ? [single] : []).filter(Boolean);
      const firstTreatmentId = allTreatmentIds[0] ?? null;
      return {
        id: p.id as string,
        name: p.name as string,
        description: (p.description as string | null) ?? null,
        is_custom: Boolean(p.is_custom),
        price: Number(p.price ?? 0),
        compare_at_price: p.compare_at_price == null ? null : Number(p.compare_at_price),
        session_count: Number(p.session_count ?? 1),
        duration_minutes: p.duration_minutes == null ? null : Number(p.duration_minutes),
        expiry_days: (p.expiry_days as number | null) ?? null,
        allow_split_payment: Boolean(p.allow_split_payment),
        firstTreatmentId,
        treatmentIds: allTreatmentIds,
      };
    });


    return {
      profileId: profile.id,
      clinicName: profile.clinic_name,
      treatments: treatments ?? [],
      pricing: pricing ?? [],
      practitionerTreatments,
      // Per-team-member minimum notice (null = use the clinic-wide setting).
      practitionerNotice:
        (
          await sb
            .from("practitioners")
            .select("id, name, active, booking_min_notice_hours")
            .eq("profile_id", profile.id)
        ).data ?? [],
      // Whether patients must pick a practitioner (the booking page shows a
      // picker if the choice from the clinic page didn't come through).
      practitionerSelectionMode:
        ((profile as { practitioner_selection_mode?: string | null }).practitioner_selection_mode ?? "optional") as
          | "required"
          | "optional"
          | "first_available",
      locations: bookableLocations,
      rules: rules ?? [],
      theme: theme ?? null,
      brandColor: (profile as { brand_color?: string | null }).brand_color ?? null,
      termsHtml: (profile as { terms_html?: string | null }).terms_html ?? null,
      termsRequired: (profile as { terms_required?: boolean | null }).terms_required ?? false,
      bookableFrom,
      settings: await loadBookingSettings(profile.id, profile as Record<string, unknown>),
      selectedPackages,
      rotaAnchor,
    };
  });




export const getDayAvailability = createServerFn({ method: "GET" })
  .inputValidator(
    (input: { profileId: string; date: string; locationId?: string | null; practitionerId?: string | null; treatmentIds?: string[] }) => input,
  )
  .handler(async ({ data }) => {
    const sb = publicClient();
    // When the patient has chosen a practitioner, only that person's hours,
    // time off and bookings count. Rows with no practitioner are clinic-wide
    // and always apply, which is also the fallback for clinics that never set
    // anything up per person.
    const pid = data.practitionerId ?? null;
    const matchPract = (rowPract: string | null | undefined) => !pid || !rowPract || rowPract === pid;
    // With "no preference", hours belonging to a practitioner who doesn't
    // offer the service being booked must not create bookable slots.
    const eligible = await eligiblePractitionerIds(sb, data.profileId, pid, data.treatmentIds);
    const grantsAvailability = (rowPract: string | null | undefined) =>
      !rowPract || (pid ? rowPract === pid : !eligible || eligible.has(rowPract));
    // Use admin client to read appointments — anon has no SELECT policy on appointments,
    // so without this booked slots would not appear as busy to public visitors.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Fetch profile settings (buffer, daily cap) via admin so RLS doesn't block us.
    const { data: profileRow } = await supabaseAdmin
      .from("profiles")
      .select("booking_buffer_before_minutes,booking_buffer_after_minutes,booking_daily_cap")
      .eq("id", data.profileId)
      .maybeSingle();
    const bufferBefore = Number(profileRow?.booking_buffer_before_minutes ?? 0);
    const bufferAfter = Number(profileRow?.booking_buffer_after_minutes ?? 0);
    const dailyCap = profileRow?.booking_daily_cap ?? null;

    const { data: blockedRows } = await sb
      .from("blocked_dates")
      .select("id,location_id,practitioner_id")
      .eq("profile_id", data.profileId)
      .eq("date", data.date);
    let isBlocked = (blockedRows ?? []).some(
      (b) =>
        (!b.location_id || !data.locationId || b.location_id === data.locationId) &&
        matchPract((b as { practitioner_id?: string | null }).practitioner_id),
    );
    // A closure set for THIS specific location can only be re-opened by an
    // ad-hoc slot that is also scoped to this location — an "all locations"
    // opening must not cancel a location-specific closure.
    const hasLocationSpecificBlock = (blockedRows ?? []).some(
      (b) =>
        !!b.location_id &&
        !!data.locationId &&
        b.location_id === data.locationId &&
        matchPract((b as { practitioner_id?: string | null }).practitioner_id),
    );

    const { data: appts } = await supabaseAdmin
      .from("appointments")
      .select("id,start_time,end_time,location_id,practitioner_id,status,payment_status,payment_hold_expires_at,treatment_id,clinic_visit_id")
      .eq("profile_id", data.profileId)
      .eq("scheduled_date", data.date)
      .neq("status", "cancelled");

    // Release slots that were held for a Stripe checkout that the patient
    // abandoned: an unpaid pending appointment whose hold timestamp has
    // passed no longer blocks availability. We also actively cancel those
    // rows so they stop appearing on patient profiles and dashboards.
    const nowMs = Date.now();
    const expiredIds: string[] = [];
    // Bookings for a prescriber clinic day take one of that day's places
    // whoever they are with, so they are reported for every practitioner.
    const clinicBookings: { id: string; start_time: string; end_time: string; location_id: string | null; practitioner_id: string | null; treatment_id: string | null; clinic_visit_id: string | null }[] = [];
    const activeAppts = (appts ?? []).filter((a) => {
      const held = (a as { payment_hold_expires_at?: string | null; id?: string }).payment_hold_expires_at;
      const paid = (a as { payment_status?: string }).payment_status === "paid";
      const pending = a.status === "pending";
      const live = !held || paid || !pending || new Date(held).getTime() > nowMs;
      if (!live) {
        const id = (a as { id?: string }).id;
        if (id) expiredIds.push(id);
        return false;
      }
      const row = a as { id: string; treatment_id?: string | null; clinic_visit_id?: string | null; practitioner_id?: string | null };
      if (row.clinic_visit_id || (row.treatment_id && (data.treatmentIds ?? []).includes(row.treatment_id))) {
        clinicBookings.push({
          id: row.id,
          start_time: a.start_time,
          end_time: a.end_time,
          location_id: a.location_id,
          practitioner_id: row.practitioner_id ?? null,
          treatment_id: row.treatment_id ?? null,
          clinic_visit_id: row.clinic_visit_id ?? null,
        });
      }
      return matchPract(row.practitioner_id);
    });
    if (expiredIds.length > 0) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: "cancelled" } as never)
        .in("id", expiredIds);
    }


    // Daily cap: if reached, block the date entirely.
    if (dailyCap != null && activeAppts.length >= Number(dailyCap)) {
      isBlocked = true;
    }

    // Apply buffer padding around each existing appointment so slots respect setup time.
    const padTime = (t: string, delta: number) => {
      const [h, m, s] = t.split(":").map(Number);
      const total = Math.max(0, h * 60 + m + delta);
      const hh = String(Math.floor(total / 60)).padStart(2, "0");
      const mm = String(total % 60).padStart(2, "0");
      return `${hh}:${mm}:${String(s ?? 0).padStart(2, "0")}`;
    };
    const paddedAppts = activeAppts.map((a) => ({
      ...a,
      start_time: bufferBefore ? padTime(a.start_time, -bufferBefore) : a.start_time,
      end_time: bufferAfter ? padTime(a.end_time, bufferAfter) : a.end_time,
    }));


    // Scheduled one-off windows stay hidden from clients until their go-live moment.
    const { data: overrides } = await sb
      .from("availability_overrides")
      .select("start_time,end_time,slot_interval,location_id,practitioner_id")
      .eq("profile_id", data.profileId)
      .eq("date", data.date)
      .or(`publish_at.is.null,publish_at.lte.${new Date().toISOString()}`);

    const { data: blockedTimes } = await sb
      .from("blocked_times")
      .select("start_time,end_time,location_id,practitioner_id")
      .eq("profile_id", data.profileId)
      .eq("date", data.date);
    const blockedBusy = (blockedTimes ?? [])
      .filter((b) => !b.location_id || !data.locationId || b.location_id === data.locationId)
      .filter((b) => matchPract((b as { practitioner_id?: string | null }).practitioner_id))
      .map((b) => ({ start_time: b.start_time, end_time: b.end_time, location_id: b.location_id, status: "blocked", practitioner_id: (b as { practitioner_id?: string | null }).practitioner_id ?? null }));

    // Overrides with a location only apply at that location; null = every location.
    const scopedOverrides = (overrides ?? [])
      .filter((o) => !o.location_id || !data.locationId || o.location_id === data.locationId)
      .filter((o) => grantsAvailability((o as { practitioner_id?: string | null }).practitioner_id));

    // An ad-hoc slot added for this date is an explicit opening, so it beats a
    // closed/blocked day. The daily cap still applies.
    const capReached = dailyCap != null && activeAppts.length >= Number(dailyCap);
    const openingOverrides = hasLocationSpecificBlock
      ? scopedOverrides.filter((o) => o.location_id === data.locationId)
      : scopedOverrides;
    if (openingOverrides.length > 0 && !capReached) isBlocked = false;



    // Associate practitioners hosted inside another clinic can only take
    // bookings while a room is free at the host clinic.
    let roomBusy: { start_time: string; end_time: string; status: string; location_id: string | null }[] = [];
    try {
      const { associateRoomBusy } = await import("./associates.server");
      roomBusy = (await associateRoomBusy(supabaseAdmin, data.profileId, data.date)).map((b) => ({ ...b, location_id: null }));
    } catch (e) {
      console.error("[getDayAvailability] associate room check failed", e);
    }

    return { isBlocked, busy: [...paddedAppts, ...blockedBusy, ...roomBusy], overrides: openingOverrides, clinicBookings };


  });



export const getMonthAvailability = createServerFn({ method: "GET" })
  .inputValidator(
    (input: {
      profileId: string;
      year: number;
      month: number;
      locationId?: string | null;
      practitionerId?: string | null;
      /** Total length of what's being booked; days with no gap this long are greyed out. */
      durationMinutes?: number | null;
      treatmentIds?: string[];
    }) => input,
  )
  .handler(async ({ data }) => {
    const sb = publicClient();
    const pid = data.practitionerId ?? null;
    const matchPract = (rowPract: string | null | undefined) => !pid || !rowPract || rowPract === pid;
    // With "no preference", days/hours belonging only to practitioners who
    // don't offer the service being booked must not appear bookable.
    const eligible = await eligiblePractitionerIds(sb, data.profileId, pid, data.treatmentIds);
    const grantsAvailability = (rowPract: string | null | undefined) =>
      !rowPract || (pid ? rowPract === pid : !eligible || eligible.has(rowPract));
    const start = new Date(Date.UTC(data.year, data.month - 1, 1));
    const end = new Date(Date.UTC(data.year, data.month, 0));
    const startIso = start.toISOString().slice(0, 10);
    const endIso = end.toISOString().slice(0, 10);

    const { data: rules } = await sb
      .from("availability_rules")
      .select("day_of_week,location_id,practitioner_id,cycle_length,weeks_mask,effective_from,effective_to,start_time,end_time")
      .eq("profile_id", data.profileId);
    const { data: blocked } = await sb
      .from("blocked_dates")
      .select("date,location_id,practitioner_id")
      .eq("profile_id", data.profileId)
      .gte("date", startIso)
      .lte("date", endIso);
    const { data: overrides } = await sb
      .from("availability_overrides")
      .select("date,start_time,end_time,location_id,practitioner_id")
      .eq("profile_id", data.profileId)
      .gte("date", startIso)
      .lte("date", endIso)
      .or(`publish_at.is.null,publish_at.lte.${new Date().toISOString()}`);

    const { data: anchorRes } = await sb.rpc("get_rota_anchor", { p_profile_id: data.profileId });
    const anchorIso = (anchorRes as string | null) ?? null;
    const { ruleAppliesOnDate } = await import("@/lib/rota");

    const matchLoc = (rowLoc: string | null) =>
      !data.locationId || !rowLoc || rowLoc === data.locationId;
    const scopedRules = (rules ?? []).filter((r) =>
      grantsAvailability((r as { practitioner_id?: string | null }).practitioner_id),
    );
    const activeDays = Array.from(
      new Set(scopedRules.filter((r) => matchLoc(r.location_id)).map((r) => r.day_of_week)),
    );
    const blockedDates = (blocked ?? [])
      .filter((b) => matchLoc(b.location_id))
      .filter((b) => matchPract((b as { practitioner_id?: string | null }).practitioner_id))
      .map((b) => b.date);
    // Dates closed specifically for the selected location: only an ad-hoc slot
    // scoped to that same location can re-open them.
    const locationBlockedDates = new Set(
      (blocked ?? [])
        .filter((b) => !!b.location_id && !!data.locationId && b.location_id === data.locationId)
        .map((b) => b.date),
    );
    const overrideDates = (overrides ?? [])
      .filter((o) => matchLoc(o.location_id))
      .filter((o) => grantsAvailability((o as { practitioner_id?: string | null }).practitioner_id))
      .filter((o) => !locationBlockedDates.has(o.date) || o.location_id === data.locationId)
      .map((o) => o.date);
    const scopedOverrides = (overrides ?? [])
      .filter((o) => matchLoc(o.location_id))
      .filter((o) => grantsAvailability((o as { practitioner_id?: string | null }).practitioner_id))
      .filter((o) => !locationBlockedDates.has(o.date) || o.location_id === data.locationId);

    // Expand rota-aware open dates across the month
    const openDates: string[] = [];
    const windowsByDate = new Map<string, Array<{ start: number; end: number }>>();
    const monthDays = new Date(Date.UTC(data.year, data.month, 0)).getUTCDate();
    const toMin = (t: string) => {
      const [h, m] = String(t).split(":").map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    for (let d = 1; d <= monthDays; d++) {
      const dt = new Date(Date.UTC(data.year, data.month - 1, d));
      const iso = dt.toISOString().slice(0, 10);
      const dow = dt.getUTCDay();
      const applicable = scopedRules.filter(
        (r) => r.day_of_week === dow && matchLoc(r.location_id) && ruleAppliesOnDate(r, iso, anchorIso),
      );
      if (applicable.length > 0) {
        openDates.push(iso);
        windowsByDate.set(
          iso,
          applicable.map((r) => ({ start: toMin(r.start_time as string), end: toMin(r.end_time as string) })),
        );
      }
    }

    // One-off open dates add their own working windows on top of the weekly rota.
    for (const o of scopedOverrides) {
      if (!o.start_time || !o.end_time) continue;
      const iso = String(o.date);
      const arr = windowsByDate.get(iso) ?? [];
      arr.push({ start: toMin(o.start_time as string), end: toMin(o.end_time as string) });
      windowsByDate.set(iso, arr);
    }

    // Fully booked days: every working window on that date is consumed by
    // existing appointments / blocked times, so there is nothing to offer.
    const fullDates: string[] = [];
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profileRow } = await supabaseAdmin
        .from("profiles")
        .select("booking_daily_cap")
        .eq("id", data.profileId)
        .maybeSingle();
      const dailyCap = profileRow?.booking_daily_cap ?? null;

      const { data: appts } = await supabaseAdmin
        .from("appointments")
        .select("scheduled_date,start_time,end_time,location_id,practitioner_id,status,payment_status,payment_hold_expires_at")
        .eq("profile_id", data.profileId)
        .gte("scheduled_date", startIso)
        .lte("scheduled_date", endIso)
        .neq("status", "cancelled");
      const nowMs = Date.now();
      const live = (appts ?? []).filter((a) => {
        if (!matchPract((a as { practitioner_id?: string | null }).practitioner_id)) return false;
        const held = (a as { payment_hold_expires_at?: string | null }).payment_hold_expires_at;
        const paid = (a as { payment_status?: string }).payment_status === "paid";
        if (!held || paid || a.status !== "pending") return true;
        return new Date(held).getTime() > nowMs;
      });

      const { data: bTimes } = await sb
        .from("blocked_times")
        .select("date,start_time,end_time,location_id,practitioner_id")
        .eq("profile_id", data.profileId)
        .gte("date", startIso)
        .lte("date", endIso);

      const busyByDate = new Map<string, Array<{ start: number; end: number }>>();
      const push = (iso: string, s: number, e: number) => {
        const arr = busyByDate.get(iso) ?? [];
        arr.push({ start: s, end: e });
        busyByDate.set(iso, arr);
      };
      const countByDate = new Map<string, number>();
      for (const a of live) {
        const iso = String(a.scheduled_date);
        if (!matchLoc((a as { location_id: string | null }).location_id)) continue;
        countByDate.set(iso, (countByDate.get(iso) ?? 0) + 1);
        if (a.start_time && a.end_time) push(iso, toMin(a.start_time as string), toMin(a.end_time as string));
      }
      for (const b of bTimes ?? []) {
        if (!matchLoc(b.location_id)) continue;
        if (!matchPract((b as { practitioner_id?: string | null }).practitioner_id)) continue;
        push(String(b.date), toMin(b.start_time as string), toMin(b.end_time as string));
      }

      // A day is only bookable if it still has ONE continuous gap long enough
      // for the whole appointment. Explicit zero-minute bookings still need
      // an available start time, but must not require a 15-minute gap.
      // Check every day the patient could click: weekly rota days AND one-off
      // open dates (clinics that work purely from one-off dates have no rota).
      for (const iso of Array.from(new Set([...openDates, ...overrideDates]))) {
        if (blockedDates.includes(iso) && !overrideDates.includes(iso)) continue;
        if (dailyCap != null && (countByDate.get(iso) ?? 0) >= Number(dailyCap)) {
          fullDates.push(iso);
          continue;
        }
        const windows = windowsByDate.get(iso) ?? [];
        if (windows.length === 0) continue;
        const busy = (busyByDate.get(iso) ?? []).slice().sort((x, y) => x.start - y.start);
        let maxGap = 0;
        for (const w of windows) {
          let cursor = w.start;
          for (const b of busy) {
            if (b.end <= cursor || b.start >= w.end) continue;
            if (b.start > cursor) maxGap = Math.max(maxGap, b.start - cursor);
            cursor = Math.max(cursor, b.end);
            if (cursor >= w.end) break;
          }
          if (cursor < w.end) maxGap = Math.max(maxGap, w.end - cursor);
        }
        if (!bookingFitsGap(maxGap, data.durationMinutes)) fullDates.push(iso);
      }
    } catch (e) {
      console.error("[getMonthAvailability] fully-booked check failed", e);
    }

    return { activeDays, blockedDates, overrideDates, openDates, fullDates, rotaAnchor: anchorIso };
  });




export const DEFAULT_CARD_CAPTURE_POLICY =
  "I authorise the clinic to securely store my card details and to charge the cancellation or no-show fee set out in their booking policy if I cancel late or do not attend.";

export type PaymentChoice = {
  /** "card_capture" = store the card (no charge now) and pay in clinic.
   *  "cash_deposit" = pay the deposit online now, remaining balance in cash. */
  mode: "deposit" | "full" | "cash" | "cash_deposit" | "card_capture";
  method: "card" | "klarna" | "clearpay";
  /** Patient ticked the clinic's cancellation / no-show policy. */
  policyAgreed?: boolean;
};

// A booking either hands the patient off to Stripe's hosted checkout page,
// or (when the practitioner has opted into save-card-on-file) renders our
// own embedded Stripe Elements form so we can hide Apple Pay / Google Pay /
// Link. Exactly one of these will be non-null.
export type BookingPaymentResult =
  | { kind: "hosted"; checkoutUrl: string }
  | {
      kind: "embedded";
      /** "setup" = card capture (nothing charged), "payment" = deposit / full. */
      mode?: "payment" | "setup";
      clientSecret: string;
      paymentIntentId: string;
      publishableKey: string;
      connectedAccountId: string;
      amountCents: number;
      currency: string;
      returnUrl: string;
    };

export const getPublicPaymentOptions = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select(
        "stripe_connect_account_id,stripe_connect_onboarding_status,payment_card_full_enabled,payment_deposit_enabled,require_deposit_to_confirm,payment_klarna_enabled,payment_clearpay_enabled,payment_pass_fees_to_customer,deposit_amount_cents,deposit_type,deposit_percent,deposit_per_booking,payment_surcharge_card_enabled,payment_surcharge_card_percent,payment_surcharge_bnpl_enabled,payment_surcharge_bnpl_percent,payment_surcharge_deposit_enabled,payment_surcharge_deposit_percent,stripe_fee_pass_to_patient,stripe_fee_bnpl_pass_to_patient,stripe_fee_card_percent,stripe_fee_card_fixed_cents,stripe_fee_bnpl_percent,stripe_fee_bnpl_fixed_cents,allow_pay_in_clinic,cash_only_balance,payment_card_capture_enabled,card_capture_policy_text",
      )
      .eq("slug", data.slug.toLowerCase())
      .maybeSingle();
    if (!prof) {
      return { configured: false } as const;
    }
    const active = !!prof.stripe_connect_account_id
      && (!prof.stripe_connect_onboarding_status || prof.stripe_connect_onboarding_status === "active");
    const cashOnlyBalance = !!(prof as { cash_only_balance?: boolean }).cash_only_balance;
    const depositEnabled = !!prof.payment_deposit_enabled;
    // "Cash for the remaining balance" is an ADDITIONAL patient choice — it no
    // longer hides paying in full online.
    const fullCardEnabled = prof.payment_card_full_enabled !== false;
    return {
      configured: active,
      requireDepositToConfirm: !!prof.require_deposit_to_confirm || depositEnabled,
      // Card capture only needs the card form — it must still show when the
      // clinic has turned off deposits and full card payments.
      cardEnabled: fullCardEnabled || depositEnabled || !!(prof as { payment_card_capture_enabled?: boolean }).payment_card_capture_enabled,
      fullCardEnabled,
      klarnaEnabled: !!prof.payment_klarna_enabled,
      clearpayEnabled: !!prof.payment_clearpay_enabled,
      depositEnabled,
      // Cash-for-balance implies the patient may settle in cash at the clinic.
      cashEnabled: prof.allow_pay_in_clinic !== false || cashOnlyBalance,
      // "Pay in full in cash" is governed by its own toggle, separately from
      // the deposit-then-cash-balance option.
      allowPayInClinic: prof.allow_pay_in_clinic !== false,

      cardCaptureEnabled: !!(prof as { payment_card_capture_enabled?: boolean }).payment_card_capture_enabled,
      cardCapturePolicy:
        ((prof as { card_capture_policy_text?: string | null }).card_capture_policy_text ?? "").trim() || null,
      cashOnlyBalance,
      depositCents: Math.max(0, Number(prof.deposit_amount_cents ?? 0)),
      depositType: ((prof as { deposit_type?: string | null }).deposit_type as "fixed" | "percent" | null) === "percent" ? "percent" as const : "fixed" as const,
      depositPercent: Math.max(0, Math.min(100, Number((prof as { deposit_percent?: number | null }).deposit_percent ?? 0))),
      depositPerBooking: !!(prof as { deposit_per_booking?: boolean | null }).deposit_per_booking,
      passFees: !!prof.payment_pass_fees_to_customer,
      surcharges: {
        cardPercent: prof.payment_surcharge_card_enabled ? Number(prof.payment_surcharge_card_percent ?? 0) : 0,
        bnplPercent: prof.payment_surcharge_bnpl_enabled ? Number(prof.payment_surcharge_bnpl_percent ?? 0) : 0,
        depositPercent: prof.payment_surcharge_deposit_enabled ? Number(prof.payment_surcharge_deposit_percent ?? 0) : 0,
      },
      stripeFee: {
        passToPatient: !!prof.stripe_fee_pass_to_patient,
        cardPercent: Number(prof.stripe_fee_card_percent ?? 0),
        cardFixedCents: Math.round(Number(prof.stripe_fee_card_fixed_cents ?? 0)),
        bnplPercent: Number(prof.stripe_fee_bnpl_percent ?? 0),
        bnplFixedCents: Math.round(Number(prof.stripe_fee_bnpl_fixed_cents ?? 0)),
      },
    } as const;
  });

export const requestBooking = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      profileId: string;
      treatmentId: string;
      locationId?: string | null;
      date: string;
      startTime: string;
      endTime: string;
      patientName: string;
      patientEmail: string;
      patientPhone?: string;
      patientDob?: string | null;
      patientAddress?: {
        line1?: string;
        line2?: string;
        city?: string;
        postcode?: string;
        country?: string;
      } | null;
      notes?: string;
      basePrice: number;
      patientUserId?: string | null;
      practitionerId?: string | null;
      paymentChoice?: PaymentChoice | null;
      modelSlotId?: string | null;
      discountCode?: string | null;
      addonIds?: string[];
      useCredit?: boolean;
    }) => input,
  )

  .handler(async ({ data }) => {
    if (!isFullName(data.patientName)) throw new Error(FULL_NAME_MESSAGE);
    data.patientName = cleanPatientName(data.patientName);
    const sb = publicClient();
    await assertPublicPaymentAccess(sb, data.profileId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("auto_confirm_bookings,require_account_to_book,slug,clinic_name,stripe_connect_account_id,stripe_connect_onboarding_status,payment_deposit_enabled,require_deposit_to_confirm,deposit_amount_cents,deposit_type,deposit_percent,deposit_per_booking,payment_card_full_enabled,payment_klarna_enabled,payment_clearpay_enabled,payment_pass_fees_to_customer,payment_surcharge_card_enabled,payment_surcharge_card_percent,payment_surcharge_bnpl_enabled,payment_surcharge_bnpl_percent,payment_surcharge_deposit_enabled,payment_surcharge_deposit_percent,stripe_fee_pass_to_patient,stripe_fee_bnpl_pass_to_patient,stripe_fee_card_percent,stripe_fee_card_fixed_cents,stripe_fee_bnpl_percent,stripe_fee_bnpl_fixed_cents,save_card_on_file,payment_card_capture_enabled,card_capture_policy_text,allow_pay_in_clinic,cash_only_balance")
      .eq("id", data.profileId)
      .maybeSingle();
    {
      const { assertNotDemoPatientBooking } = await import("./demo-guard.server");
      await assertNotDemoPatientBooking(data.profileId, data.patientEmail);
    }
    if (prof?.require_account_to_book && !data.patientUserId) {
      throw new Error("Please sign in to book — this clinic requires an account.");
    }
    const paymentTreatments = await getServicePaymentTreatments(data.profileId, [data.treatmentId]);
    let paymentChoice = (paymentTreatments.every((t) => t.payment_mode === "pay_in_clinic") && !paymentTreatments.some((t) => t.service_payment_requirement === "full"))
      ? ({ mode: "cash", method: "card" } as PaymentChoice)
      : normaliseBookingPaymentChoice(prof, data.paymentChoice ?? null);
    // Auto-confirm target status once we know payment isn't required. We always
    // insert as "pending" first so the notify_new_booking trigger doesn't fire
    // for bookings that end up abandoning Stripe checkout.
    const finalStatus = prof?.auto_confirm_bookings === false ? "pending" : "confirmed";
    const status = "pending";

    const { data: blk } = await sb
      .from("clinic_clients")
      .select("id")
      .eq("profile_id", data.profileId)
      .ilike("email", data.patientEmail)
      .eq("is_blocked", true)
      .maybeSingle();
    if (blk) throw new Error("Unable to book online. Please contact the clinic directly.");
    {
      const { assertOfferStillOpen } = await import("./limited-category.server");
      await assertOfferStillOpen(supabaseAdmin, data.profileId, { treatmentIds: [data.treatmentId] });
    }

    // Never trust the browser's price: recompute it from the clinic's own
    // settings (practitioner override, sale window, model slot, add-ons,
    // promo/gift-card/points code and membership credit) and reject the
    // booking when the browser's amount doesn't match.
    const {
      treatmentListPrice,
      addonTotalCents,
      verifyDiscountCode,
      creditApplicableCents,
      assertPriceMatches,
      PRICE_TOLERANCE,
    } = await import("./booking-price.server");
    let expectedPrice = await treatmentListPrice(supabaseAdmin, {
      profileId: data.profileId,
      treatmentId: data.treatmentId,
      practitionerId: data.practitionerId ?? null,
      modelSlotId: data.modelSlotId ?? null,
    });
    if (data.discountCode) {
      const disc = await verifyDiscountCode(supabaseAdmin, {
        slug: prof?.slug ?? "",
        code: data.discountCode,
        treatmentIds: [data.treatmentId],
        totalPounds: expectedPrice,
        patientUserId: data.patientUserId ?? null,
        appointmentDate: data.date,
      });
      if (disc && disc.appliesTo.includes(data.treatmentId)) {
        const off = disc.kind === "percent" ? expectedPrice * (disc.amount / 100) : disc.amount;
        expectedPrice = Math.max(0, expectedPrice - Math.min(off, expectedPrice));
      }
    }
    expectedPrice +=
      (await addonTotalCents(supabaseAdmin, data.profileId, [data.treatmentId], data.addonIds ?? [])) / 100;
    if (data.useCredit && data.patientUserId) {
      const creditCents = await creditApplicableCents(supabaseAdmin, {
        profileId: data.profileId,
        patientUserId: data.patientUserId,
        treatmentIds: [data.treatmentId],
        totalCents: Math.round(expectedPrice * 100),
      });
      expectedPrice = Math.max(0, expectedPrice - creditCents / 100);
    }
    // Split-payment plans charge one session's share per appointment.
    const { data: treatRow } = await supabaseAdmin
      .from("treatments")
      .select("session_count, allow_split_payment")
      .eq("id", data.treatmentId)
      .maybeSingle();
    const sessionCount = Math.max(1, Number((treatRow as { session_count?: number } | null)?.session_count ?? 1));
    const splitAllowed =
      Boolean((treatRow as { allow_split_payment?: boolean } | null)?.allow_split_payment) && sessionCount > 1 && !paymentTreatments.some((t) => t.service_payment_requirement === "full");
    let serverPrice: number;
    try {
      serverPrice = assertPriceMatches(expectedPrice, data.basePrice);
    } catch (e) {
      if (splitAllowed && Math.abs(expectedPrice / sessionCount - data.basePrice) <= PRICE_TOLERANCE) {
        serverPrice = expectedPrice / sessionCount;
      } else {
        throw e;
      }
    }

    const servicePaymentLines = paymentTreatments.map((t) => ({
      amountCents: Math.round(serverPrice * 100),
      requirement: t.service_payment_requirement,
      depositAmount: t.deposit_amount,
      defaultBaseCents: data.modelSlotId ? Math.round(serverPrice * 100) : Math.round(Number(t.price ?? 0) * 100),
    }));
    paymentChoice = enforceServicePaymentChoice(paymentChoice, servicePaymentLines, clinicDepositSettings(prof)) as PaymentChoice | null;

    // Idempotency guard: reject duplicate submissions of the same booking
    // (same clinic + treatment + slot + patient email) inside a 5-minute window.
    {
      const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: dup } = await sb
        .from("appointments")
        .select("id,status,payment_status,payment_hold_expires_at")
        .eq("profile_id", data.profileId)
        .eq("treatment_id", data.treatmentId)
        .eq("scheduled_date", data.date)
        .eq("start_time", data.startTime)
        .ilike("patient_email", data.patientEmail)
        .gte("created_at", cutoff)
        .neq("status", "cancelled")
        .maybeSingle();
      if (dup) {
        const unpaidBooking = dup.payment_status !== "paid";
        if (unpaidBooking && bookingNeedsStripePayment(prof, paymentChoice, serverPrice)) {
          await supabaseAdmin
            .from("appointments")
            .update({ status: "cancelled", payment_hold_expires_at: null } as never)
            .eq("id", dup.id as string)
            .neq("payment_status", "paid");
          // Kill the Stripe session/intent already issued for the superseded
          // appointment so the patient cannot complete both and pay twice.
          if (prof?.stripe_connect_account_id) {
            try {
              const { voidOpenBookingPayments } = await import("./stripe.server");
              await voidOpenBookingPayments({
                accountId: prof.stripe_connect_account_id,
                appointmentIds: [dup.id as string],
              });
            } catch (e) {
              console.error("[requestBooking] voiding superseded payment failed", e);
            }
          }
        } else {
          return { id: dup.id as string, consents: [], medicalForms: [], checkoutUrl: null, embeddedPayment: null };
        }
      }
    }


    // Double-booking guard: re-check the slot on the server (browser
    // availability can be stale) before writing the appointment.
    const { assertSlotAvailable, lostBookingRace } = await import("./booking-conflict.server");
    const slotRanges = [{ start: data.startTime, end: data.endTime }];
    // Model slots are explicitly advertised by the practitioner, so they are
    // not re-checked against the normal diary here.
    // Only pre-check when the patient chose a practitioner; auto-assigned
    // bookings pick a free team member and are verified by the race check.
    if (!data.modelSlotId && data.practitionerId) {
      await assertSlotAvailable({
        admin: supabaseAdmin,
        profileId: data.profileId,
        date: data.date,
        ranges: slotRanges.map((r) => ({ ...r, practitionerId: data.practitionerId })),
        locationId: data.locationId ?? null,
      });
    }

    const id = crypto.randomUUID();
    // A model slot can be advertised for a specific team member; that person
    // takes the booking unless the patient already picked someone.
    let modelSlotPractitionerId: string | null = null;
    if (data.modelSlotId) {
      const { data: ms } = await supabaseAdmin
        .from("model_slots")
        .select("practitioner_id")
        .eq("id", data.modelSlotId)
        .eq("profile_id", data.profileId)
        .maybeSingle();
      modelSlotPractitionerId = (ms as { practitioner_id?: string | null } | null)?.practitioner_id ?? null;
      if (
        modelSlotPractitionerId &&
        data.practitionerId &&
        data.practitionerId !== modelSlotPractitionerId
      ) {
        throw new Error(
          "This model slot is with a different practitioner. Please go back and choose another slot.",
        );
      }
    }
    // The practitioner decides whose Stripe account takes the deposit, so the
    // patient's choice is validated and never silently swapped for someone
    // else (and "choose your practitioner" clinics never auto-assign).
    const { validateChosenPractitioner } = await import("./practitioner-assign.server");
    const chosenPractitionerId = await validateChosenPractitioner(sb, {
      profileId: data.profileId,
      practitionerId: data.practitionerId ?? null,
      treatmentIds: [data.treatmentId],
      fallbackPractitionerId: modelSlotPractitionerId,
      allowNone: !!data.modelSlotId,
    });
    const assignedPractitionerId =
      chosenPractitionerId ??
      modelSlotPractitionerId ??
      (await resolveBookingPractitioner(sb, {
        profileId: data.profileId,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        locationId: data.locationId ?? null,
        treatmentIds: [data.treatmentId],
      }));
    const { error } = await sb.from("appointments").insert({
      id,
      profile_id: data.profileId,
      treatment_id: data.treatmentId,
      location_id: data.locationId ?? null,
      practitioner_id: assignedPractitionerId,
      scheduled_date: data.date,
      start_time: data.startTime,
      end_time: data.endTime,
      patient_name: data.patientName,
      patient_email: data.patientEmail,
      patient_phone: data.patientPhone ?? null,
      patient_dob: data.patientDob ?? null,
      patient_address: data.patientAddress ?? null,
      patient_user_id: data.patientUserId ?? null,
      notes: data.notes ?? null,
      status,
      payment_status: "pending",
      base_amount: serverPrice,
      total_amount: serverPrice,
      model_slot_id: data.modelSlotId ?? null,
    });
    if (error) throw new Error(error.message);

    // Race check: if a competing booking for the same slot was created first,
    // roll ours back rather than leaving the clinic double-booked.
    if (
      await lostBookingRace({
        admin: supabaseAdmin,
        profileId: data.profileId,
        date: data.date,
        ranges: slotRanges.map((r) => ({ ...r, practitionerId: assignedPractitionerId ?? null })),
        ownIds: [id],
        locationId: data.locationId ?? null,
      })
    ) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: "cancelled", payment_hold_expires_at: null } as never)
        .eq("id", id);
      const { SLOT_TAKEN_MESSAGE } = await import("./booking-conflict.server");
      throw new Error(SLOT_TAKEN_MESSAGE);
    }


    // Claim the model slot so it disappears from public listings.
    if (data.modelSlotId) {
      await supabaseAdmin
        .from("model_slots")
        .update({ booked_appointment_id: id } as never)
        .eq("id", data.modelSlotId)
        .eq("profile_id", data.profileId)
        .is("booked_appointment_id", null);
    }


    // Create one appointment_consent row per consent template attached to the treatment
    const { data: links } = await sb
      .from("treatment_consents")
      .select("consent_template_id")
      .eq("treatment_id", data.treatmentId);

    const consents: { token: string; consent_template_id: string }[] = [];
    if (links && links.length > 0) {
      const templateIds = links.map((l) => l.consent_template_id);
      const { data: inserted, error: cErr } = await sb.rpc("create_appointment_consents", {
        p_appointment_id: id,
        p_template_ids: templateIds,
      });
      if (cErr) throw new Error(cErr.message);
      consents.push(...((inserted ?? []) as { token: string; consent_template_id: string }[]));
    }
    // Fetch medical forms auto-created by DB trigger
    const medicalForms: { token: string; appointment_id: string; template_name: string | null }[] = [];
    {
      const { data: mfs } = await sb
        .from("appointment_medical_forms")
        .select("token, appointment_id, medical_form_templates(name)")
        .eq("appointment_id", id);
      for (const f of mfs ?? []) {
        medicalForms.push({
          token: (f as { token: string }).token,
          appointment_id: (f as { appointment_id: string }).appointment_id,
          template_name: (f as { medical_form_templates?: { name?: string } | null }).medical_form_templates?.name ?? null,
        });
      }
    }
    // Optional Stripe payment for deposit / full payment (hosted checkout or
    // embedded Payment Element depending on the save-card-on-file setting).
    let payment: BookingPaymentResult | null = null;
    const payNotes: { waived?: boolean } = {};
    try {
      payment = await maybeCreateBookingCheckout({
        profile: await resolvePayoutProfile(prof, data.profileId, assignedPractitionerId ?? null),
        appointmentIds: [id],
        totalAmount: serverPrice,
        patientEmail: data.patientEmail,
        description: `Booking with ${prof?.clinic_name ?? "clinic"}`,
        choice: paymentChoice,
        servicePaymentLines,
        notes: payNotes,
        dedupeKey: bookingDedupeKey({
          profileId: data.profileId,
          patientEmail: data.patientEmail,
          date: data.date,
          startTime: data.startTime,
          treatmentIds: [data.treatmentId],
        }),
      });
    } catch (e) {
      console.error("[requestBooking] checkout failed", e);
      if (bookingNeedsStripePayment(prof, paymentChoice, serverPrice)) {
        await supabaseAdmin
          .from("appointments")
          .update({ status: "cancelled", payment_hold_expires_at: null } as never)
          .eq("id", id)
          .eq("status", "pending")
          .eq("payment_status", "pending");
        throw new Error("Card payment could not be started. Please try again — your appointment has not been confirmed.");
      }
    }
    if (!payment && !payNotes.waived && bookingNeedsStripePayment(prof, paymentChoice, serverPrice)) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: "cancelled", payment_hold_expires_at: null } as never)
        .eq("id", id)
        .eq("status", "pending")
        .eq("payment_status", "pending");
      throw new Error("Card payment could not be started. Please try again — your appointment has not been confirmed.");
    }
    // If we handed the patient off to Stripe, hold the slot briefly. If they
    // abandon the payment the hold expires and availability re-opens; the
    // webhook clears the hold and confirms the appointment on success.
    if (payment) {
      const holdUntil = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      await supabaseAdmin
        .from("appointments")
        .update({
          status: "pending",
          payment_hold_expires_at: holdUntil,
          // Remember the payment reference so reconciliation can find the
          // right Stripe account even when it belongs to a team member.
          ...(payment.kind === "embedded"
            ? { stripe_payment_intent_id: payment.paymentIntentId }
            : {}),
        } as never)
        .eq("id", id);
    }

    // No Stripe payment required: promote to the practitioner's normal status
    // (usually "confirmed"). This UPDATE transition is what fires the new-booking
    // notification trigger — so it only fires for real, non-abandoned bookings.
    if (!payment) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: finalStatus } as never)
        .eq("id", id);
    }

    // Fire booking confirmation email now for non-Stripe bookings. Bookings
    // routed through Stripe are emailed by the webhook once payment succeeds
    // so patients don't get "confirmed" before they've paid.
    if (!payment && data.patientEmail) {
      try {
        const { sendBookingConfirmationEmails } = await import("@/lib/email/send.server");
        await sendBookingConfirmationEmails([id]);
      } catch (e) { console.error("[requestBooking] email failed", e); }
    }

    // If this practitioner is an associate hosted by another clinic, reserve a
    // room unit at the host clinic for the appointment window.
    try {
      const { allocateRoomForAppointment } = await import("./associates.server");
      await allocateRoomForAppointment(id);
    } catch (e) {
      console.error("[requestBooking] associate room allocation failed", e);
    }

    const checkoutUrl = payment?.kind === "hosted" ? payment.checkoutUrl : null;

    const embeddedPayment = payment?.kind === "embedded" ? payment : null;
    return { id, consents, medicalForms, checkoutUrl, embeddedPayment };
  });



// Build a Checkout Session on the practitioner's Connect account for a deposit
// (or full amount) when the clinic has payments configured. Returns the hosted URL
// or null if payments aren't set up / not required.
// When the clinic owner has set a team member to be paid into their OWN Stripe
// account, patient payments for that practitioner's treatments are taken on
// that account instead of the clinic's. Commission owed back to the owner is
// tracked in the clinic's commission report.
async function resolvePayoutProfile<T extends { stripe_connect_account_id?: string | null; stripe_connect_onboarding_status?: string | null } | null>(
  profile: T,
  profileId: string,
  practitionerId: string | null | undefined,
): Promise<T> {
  if (!profile || !practitionerId) return profile;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("staff_members")
      .select("payout_mode, stripe_account_id, stripe_account_status")
      .eq("profile_id", profileId)
      .eq("practitioner_id", practitionerId)
      .maybeSingle();
    const staff = data as { payout_mode?: string | null; stripe_account_id?: string | null; stripe_account_status?: string | null } | null;
    if (staff?.payout_mode === "own_account" && staff.stripe_account_id) {
      return {
        ...profile,
        stripe_connect_account_id: staff.stripe_account_id,
        stripe_connect_onboarding_status: staff.stripe_account_status ?? "active",
      };
    }
  } catch (e) {
    console.error("[resolvePayoutProfile] failed", e);
  }
  return profile;
}

async function maybeCreateBookingCheckout(args: {
  profile: {
    slug?: string | null;
    stripe_connect_account_id?: string | null;
    stripe_connect_onboarding_status?: string | null;
    payment_deposit_enabled?: boolean | null;
    require_deposit_to_confirm?: boolean | null;
    deposit_amount_cents?: number | null;
    deposit_type?: string | null;
    deposit_percent?: number | string | null;
    deposit_per_booking?: boolean | null;
    payment_card_full_enabled?: boolean | null;
    payment_klarna_enabled?: boolean | null;
    payment_clearpay_enabled?: boolean | null;
    payment_pass_fees_to_customer?: boolean | null;
    payment_surcharge_card_enabled?: boolean | null;
    payment_surcharge_card_percent?: number | string | null;
    payment_surcharge_bnpl_enabled?: boolean | null;
    payment_surcharge_bnpl_percent?: number | string | null;
    payment_surcharge_deposit_enabled?: boolean | null;
    payment_surcharge_deposit_percent?: number | string | null;
    stripe_fee_pass_to_patient?: boolean | null;
    stripe_fee_card_percent?: number | string | null;
    stripe_fee_card_fixed_cents?: number | string | null;
    stripe_fee_bnpl_percent?: number | string | null;
    stripe_fee_bnpl_fixed_cents?: number | string | null;
    save_card_on_file?: boolean | null;
    payment_card_capture_enabled?: boolean | null;
    card_capture_policy_text?: string | null;
    clinic_name?: string | null;

  } | null;
  appointmentIds: string[];
  servicePaymentLines: ServicePaymentLine[];
  totalAmount: number;
  patientEmail: string;
  description: string;
  choice?: PaymentChoice | null;
  // Stable identity of the booking attempt (clinic + patient + slot + treatments),
  // independent of the freshly generated appointment ids. Combined with the
  // amount and payment method it becomes the Stripe idempotency key, so two
  // concurrent submissions of the same booking share ONE payable session.
  dedupeKey?: string;
  // Set by this function when there is intentionally nothing to charge (free
  // booking, cash, or a £0 deposit waiver). The caller must then confirm the
  // booking instead of treating the null result as a payment failure.
  notes?: { waived?: boolean };
}): Promise<BookingPaymentResult | null> {
  const p = args.profile;
  const serviceOverride = hasServicePaymentOverride(args.servicePaymentLines);
  const serviceDue = servicePaymentDueCents(args.servicePaymentLines, clinicDepositSettings(p));
  const waive = () => { if (args.notes) args.notes.waived = true; return null; };
  if (!p) return null;
  // Free bookings (£0) never require a deposit or checkout, regardless of the
  // clinic's default deposit policy — the treatment itself has no charge.
  if (!(args.totalAmount > 0)) return waive();

  // Patient chose to pay in cash at the appointment — nothing is charged and no
  // card is stored. The booking is simply confirmed and settled in clinic.
  if (args.choice?.mode === "cash" && !(serviceOverride && serviceDue > 0)) return waive();
  if (!p.stripe_connect_account_id) return null;
  if (p.stripe_connect_onboarding_status && p.stripe_connect_onboarding_status !== "active") return null;

  // "Save my card, pay in clinic": routed exactly like a deposit — our own
  // embedded Payment Element (no hosted Checkout redirect, no wallets/Link) —
  // except it confirms a SetupIntent so nothing is charged today. The patient's
  // acceptance of the cancellation policy is recorded on the appointment and
  // the booking is confirmed once the card is stored (webhook).
  if (!(serviceOverride && serviceDue > 0) && args.choice?.mode === "card_capture" && p.payment_card_capture_enabled && args.choice.policyAgreed) {
    const policyText = (p.card_capture_policy_text ?? "").trim() || DEFAULT_CARD_CAPTURE_POLICY;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("appointments")
        .update({
          card_capture_agreed_at: new Date().toISOString(),
          card_capture_policy_text: policyText,
        } as never)
        .in("id", args.appointmentIds);
    } catch (e) {
      console.error("[maybeCreateBookingCheckout] recording card-capture consent failed", e);
    }
    try {
      const origin0 = process.env.PUBLIC_APP_URL || process.env.APP_URL || "https://modobook.uk";
      const publishableKey0 = process.env.STRIPE_PUBLISHABLE_KEY;
      if (!publishableKey0) {
        console.error("[maybeCreateBookingCheckout] STRIPE_PUBLISHABLE_KEY missing");
        return null;
      }
      const { createCardCaptureSetupIntent } = await import("./stripe.server");
      const si = await createCardCaptureSetupIntent({
        accountId: p.stripe_connect_account_id,
        customerEmail: args.patientEmail,
        metadata: {
          appointment_ids: args.appointmentIds.join(","),
          kind: "card_capture",
          patient_email: args.patientEmail,
        },
        idempotencyKey: args.dedupeKey
          ? `modo:${args.dedupeKey}:card_capture:${Math.floor(Date.now() / (10 * 60 * 1000))}`
          : undefined,
      });
      if (!si.clientSecret) return null;
      return {
        kind: "embedded",
        mode: "setup",
        clientSecret: si.clientSecret,
        paymentIntentId: si.setupIntentId,
        publishableKey: publishableKey0,
        connectedAccountId: p.stripe_connect_account_id,
        amountCents: 0,
        currency: "gbp",
        returnUrl: `${origin0}/m/${p.slug ?? ""}/account?card_saved=1&si=${si.setupIntentId}`,
      };
    } catch (e) {
      console.error("[maybeCreateBookingCheckout] card capture setup intent error", e);
      return null;
    }
  }



  const depositEnabled = !!p.payment_deposit_enabled;
  const depositPer = Math.max(0, Number(p.deposit_amount_cents ?? 0));
  const depositTypeMode: "fixed" | "percent" = (p.deposit_type === "percent") ? "percent" : "fixed";
  const depositPct = Math.max(0, Math.min(100, Number(p.deposit_percent ?? 0)));
  const fullEnabled = serviceOverride || p.payment_card_full_enabled !== false
    || !!p.payment_klarna_enabled
    || !!p.payment_clearpay_enabled;

  // Look up per-treatment deposit overrides for the appointments in this booking.
  // Treatment-level `deposit_amount` (in GBP) always wins. Otherwise use the
  // clinic default: a fixed £ amount, or a % of the treatment price.
  async function computeDepositTotalCents(): Promise<number> {
    if (serviceOverride) return serviceDue;
    if (args.appointmentIds.length === 0) return 0;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rows, error: appointmentError } = await supabaseAdmin
        .from("appointments")
        .select("treatment_id, total_amount, model_slot_id")
        .in("id", args.appointmentIds);
      if (appointmentError) throw appointmentError;

      const treatmentIds = Array.from(new Set(
        (rows ?? [])
          .map((row) => (row as { treatment_id?: string | null }).treatment_id)
          .filter((id): id is string => Boolean(id)),
      ));
      const { data: treatmentRows, error: treatmentError } = treatmentIds.length > 0
        ? await supabaseAdmin
            .from("treatments")
            .select("id, deposit_amount, price")
            .in("id", treatmentIds)
        : { data: [], error: null };
      if (treatmentError) throw treatmentError;
      const treatmentsById = new Map(
        (treatmentRows ?? []).map((treatment) => [
          (treatment as { id: string }).id,
          treatment as { deposit_amount?: number | null; price?: number | null },
        ]),
      );
      // Per-booking deposit: one deposit for the whole booking, ignoring
      // per-treatment overrides. Fixed = one flat amount; percent = % of total.
      if (p?.deposit_per_booking) {
        if (depositTypeMode === "percent" && depositPct > 0) {
          let base = 0;
          for (const r of rows ?? []) {
            const row = r as { treatment_id?: string | null; total_amount?: number | null; model_slot_id?: string | null };
            const t = row.treatment_id ? treatmentsById.get(row.treatment_id) : undefined;
            base += row.model_slot_id && row.total_amount != null
              ? Math.round(Number(row.total_amount) * 100)
              : Math.round(Number(t?.price ?? 0) * 100);
          }
          return Math.round((base * depositPct) / 100);
        }
        return depositPer;
      }
      let total = 0;
      for (const r of rows ?? []) {
        const row = r as {
          treatment_id?: string | null;
          total_amount?: number | null;
          model_slot_id?: string | null;
        };
        const t = row.treatment_id ? treatmentsById.get(row.treatment_id) : undefined;
        const overrideRaw = t?.deposit_amount != null ? Math.round(Number(t.deposit_amount) * 100) : null;
        // Null means "use the clinic default"; zero is an explicit waiver.
        // Legacy default-zero rows were normalised to null when that default
        // was removed, so newly saved zero values are intentional.
        const override = overrideRaw != null && overrideRaw >= 0 ? overrideRaw : null;
        if (override != null) {
          total += override;
        } else if (depositTypeMode === "percent" && depositPct > 0) {
          // Standard bookings: % of the treatment price, exactly as before.
          // Model slots are priced separately, so they use the booked amount.
          const baseCents = row.model_slot_id && row.total_amount != null
            ? Math.round(Number(row.total_amount) * 100)
            : Math.round(Number(t?.price ?? 0) * 100);
          total += Math.round((baseCents * depositPct) / 100);
        } else {
          total += depositPer;
        }
      }
      return total;
    } catch {
      return p?.deposit_per_booking ? depositPer : depositPer * args.appointmentIds.length;
    }
  }

  // Decide deposit vs full based on the patient's explicit choice when given,
  // otherwise fall back to legacy behaviour (deposit if configured).
  let kind: "deposit" | "checkout";
  let amountCents: number;
  // Patient's explicit "full" choice always wins — paying the full amount
  // (including via Klarna/Clearpay on the practitioner's Stripe account)
  // satisfies any deposit requirement. Only fall back to forcing a deposit
  // when the patient hasn't opted for full payment.
  const wantsDeposit = args.choice?.mode === "full"
    ? false
    : serviceOverride && serviceDue > 0
    ? true
    : args.choice?.mode === "cash_deposit"
    ? true
    : depositRequiredForProfile(p)
    ? true
    : args.choice
    ? args.choice.mode === "deposit"
    : depositEnabled && (depositPer >= 100 || (depositTypeMode === "percent" && depositPct > 0));
  if (wantsDeposit && (depositEnabled || serviceOverride)) {
    amountCents = await computeDepositTotalCents();
    if (amountCents < 100) {
      // Deposit waived (e.g. treatment-level £0 override). Fall back to a full
      // payment when the patient asked to pay now, otherwise take nothing —
      // the booking is confirmed and settled in clinic.
      if (args.choice?.mode === "full" && fullEnabled) {
        amountCents = Math.round(args.totalAmount * 100);
        kind = "checkout";
        if (amountCents < 100) return waive();
      } else {
        return waive();
      }
    } else {
      kind = "deposit";
    }
  } else if (fullEnabled) {

    amountCents = Math.round(args.totalAmount * 100);
    kind = "checkout";
  } else {
    return waive();
  }
  if (amountCents < 100) return waive();


  // Build allowed methods. When the patient picked one, restrict Stripe to
  // just that method so the fee we add matches the chosen rail exactly.
  // Card is always a valid rail for a deposit (and for a "full" payment that
  // is really just the deposit amount) — Klarna/Clearpay can't save a card,
  // so a clinic that only enabled BNPL for full payments must still take card
  // here, otherwise the patient has no way to pay a deposit.
  const enabled = {
    card: serviceOverride || p.payment_card_full_enabled !== false || (kind === "deposit" && depositEnabled),
    klarna: !!p.payment_klarna_enabled,
    clearpay: !!p.payment_clearpay_enabled,
  };
  let methodTypes: string[] = [];
  if (args.choice) {
    const m = args.choice.method;
    if (m === "card" && enabled.card) methodTypes = ["card"];
    else if (m === "klarna" && enabled.klarna) methodTypes = ["klarna"];
    else if (m === "clearpay" && enabled.clearpay) methodTypes = ["afterpay_clearpay"];
  }
  if (methodTypes.length === 0) {
    if (enabled.card) methodTypes.push("card");
    if (enabled.klarna) methodTypes.push("klarna");
    if (enabled.clearpay) methodTypes.push("afterpay_clearpay");
    if (methodTypes.length === 0) methodTypes.push("card");
  }

  // Uniform platform fee. Same fixed rate on every online payment method
  // (card, Klarna, Clearpay, deposits) so we never surcharge by payment
  // instrument — that would breach the UK Payment Services Regulations 2017.
  // The practitioner only chooses whether they absorb it or pass it on.
  const surchargeCents = platformFeeCents(amountCents, !!p.payment_pass_fees_to_customer);



  const origin = process.env.PUBLIC_APP_URL || process.env.APP_URL || "https://modobook.uk";
  const successUrl = `${origin}/m/${p.slug ?? ""}/account?paid=1&session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${origin}/m/${p.slug ?? ""}`;

  const saveCardOnFile = !!p.save_card_on_file;
  const chosenMethod = kind === "deposit" ? "card" : args.choice?.method;
  const effectivelyCard =
    kind === "deposit" || chosenMethod === "card" || (!chosenMethod && enabled.card);
  // Deposits paid by card must both take the deposit and attach the card to
  // the connected Stripe Customer for the clinic's no-show / late-cancel file.
  const shouldSaveCardOnFile = effectivelyCard && (saveCardOnFile || kind === "deposit");
  const metadata = {
    appointment_ids: args.appointmentIds.join(","),
    kind,
    surcharge_cents: String(surchargeCents),
    save_card_on_file: shouldSaveCardOnFile ? "1" : "0",
    patient_email: args.patientEmail,
  };

  // Idempotency key for Stripe: same booking + same amount + same rail inside
  // the same short window => Stripe returns the FIRST object instead of a
  // second payable one. This is what prevents a double click / double tab /
  // retried request from producing two chargeable payments.
  // The key must also cover the payload we send, otherwise a fresh submission
  // for the same slot (new appointment ids) reuses the key with different
  // parameters and Stripe rejects it, leaving the patient with no card form.
  const paramsFingerprint = (() => {
    const s = JSON.stringify(metadata);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  })();
  const idempotencyKey = args.dedupeKey
    ? `modo:${args.dedupeKey}:${kind}:${amountCents + surchargeCents}:${[...methodTypes].sort().join("-")}:${paramsFingerprint}:${Math.floor(Date.now() / (10 * 60 * 1000))}`
    : undefined;


  // Save-card-on-file: skip Stripe's hosted checkout entirely (it re-adds
  // Apple Pay + Link even when payment_method_types is ['card']) and drive an
  // embedded Payment Element on our own page. Wallets and Link are hidden
  // client-side. The total charged still includes any platform surcharge.
  // Only route to the embedded save-card flow when the patient is paying by
  // card. Klarna / Clearpay don't produce a reusable off-session card token,
  // so those must go through hosted Stripe Checkout on the practitioner's
  // connected account as normal.
  // Route to embedded save-card whenever the effective payment is card:
  // either the patient explicitly picked card, or they didn't pick anything
  // and card is enabled (default). Klarna / Clearpay explicit picks skip
  // this and go through hosted Checkout since they can't save a reusable card.
  if (effectivelyCard) {
    // Force card-only for this intent so surcharge math and the Payment
    // Element render match.
    methodTypes = ["card"];
    try {
      const { createSaveCardPaymentIntent } = await import("./stripe.server");
      const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
      if (!publishableKey) {
        console.error("[maybeCreateBookingCheckout] STRIPE_PUBLISHABLE_KEY missing");
        return null;
      }
      const totalCents = amountCents + surchargeCents;
      const intent = await createSaveCardPaymentIntent({
        accountId: p.stripe_connect_account_id,
        amountCents: totalCents,
        currency: "gbp",
        customerEmail: args.patientEmail,
        description: kind === "deposit" ? `Deposit — ${args.description}` : args.description,
        metadata,
        saveForFutureUse: shouldSaveCardOnFile,
        descriptorName: p.clinic_name,
        idempotencyKey,
      });
      if (!intent.clientSecret) return null;
      const returnUrl = `${origin}/m/${p.slug ?? ""}/account?paid=1&pi=${intent.paymentIntentId}`;
      return {
        kind: "embedded",
        clientSecret: intent.clientSecret,
        paymentIntentId: intent.paymentIntentId,
        publishableKey,
        connectedAccountId: p.stripe_connect_account_id,
        amountCents: totalCents,
        currency: "gbp",
        returnUrl,
      };
    } catch (e) {
      console.error("[maybeCreateBookingCheckout] save-card PI error", e);
      return null;
    }
  }

  try {
    const { createCheckoutSession } = await import("./stripe.server");
    const lineItems: Array<{
      quantity: number;
      price_data: {
        currency: string;
        unit_amount: number;
        product_data: { name: string };
      };
    }> = [
      {
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: amountCents,
          product_data: {
            name: kind === "deposit" ? `Deposit — ${args.description}` : args.description,
          },
        },
      },
    ];
    if (surchargeCents > 0) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: surchargeCents,
          product_data: { name: "Platform fee" },
        },
      });
    }
    const session = await createCheckoutSession({
      accountId: p.stripe_connect_account_id,
      lineItems,
      successUrl,
      cancelUrl,
      customerEmail: args.patientEmail,
      paymentMethodTypes: methodTypes as never,
      saveCardOnFile: false,
      metadata,
      descriptorName: p.clinic_name,
      idempotencyKey,
    });
    if (!session.url) return null;
    return { kind: "hosted", checkoutUrl: session.url };
  } catch (e) {
    console.error("[maybeCreateBookingCheckout] stripe error", e);
    return null;
  }
}




/**
 * Stable identity for a booking attempt: same clinic, patient, slot and
 * treatments => same key, regardless of the appointment row ids generated on
 * this particular submission.
 */
function bookingDedupeKey(input: {
  profileId: string;
  patientEmail: string;
  date: string;
  startTime: string;
  treatmentIds: string[];
}) {
  return [
    input.profileId,
    input.patientEmail.trim().toLowerCase(),
    input.date,
    input.startTime,
    [...input.treatmentIds].sort().join("+"),
  ].join("|");
}

function addMinutesToTime(time: string, mins: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + mins;
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}:00`;
}

function bookingNeedsStripePayment(
  profile: {
    stripe_connect_account_id?: string | null;
    stripe_connect_onboarding_status?: string | null;
    payment_deposit_enabled?: boolean | null;
    require_deposit_to_confirm?: boolean | null;
    deposit_amount_cents?: number | null;
    deposit_type?: string | null;
    deposit_percent?: number | string | null;
    payment_card_full_enabled?: boolean | null;
    payment_klarna_enabled?: boolean | null;
    payment_clearpay_enabled?: boolean | null;
  } | null,
  choice?: PaymentChoice | null,
  totalAmount?: number,
) {
  // Free bookings (£0) never require a Stripe payment, regardless of choice.
  if (totalAmount != null && !(totalAmount > 0)) return false;
  if (choice?.mode === "cash") return false;
  if (choice?.mode === "deposit" || choice?.mode === "cash_deposit" || choice?.mode === "full" || choice?.mode === "card_capture") return true;
  if (!profile) return false;
  if (!profile.stripe_connect_account_id) return false;
  if (profile.stripe_connect_onboarding_status && profile.stripe_connect_onboarding_status !== "active") return false;
  const depositConfigured =
    !!profile.require_deposit_to_confirm ||
    (!!profile.payment_deposit_enabled && Math.max(0, Number(profile.deposit_amount_cents ?? 0)) >= 100);
  const onlinePaymentConfigured =
    profile.payment_card_full_enabled !== false ||
    !!profile.payment_klarna_enabled ||
    !!profile.payment_clearpay_enabled;
  return depositConfigured || onlinePaymentConfigured;
}

/**
 * A service set to "Pay in clinic" (e.g. a prescribing clinic) is never charged
 * online, whatever the clinic-wide deposit / card settings say.
 */
async function getServicePaymentTreatments(profileId: string, treatmentIds: string[]) {
  const ids = Array.from(new Set(treatmentIds.filter(Boolean)));
  if (ids.length === 0) throw new Error("Choose a service to book.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("treatments")
    .select("id, payment_mode, service_payment_requirement, deposit_amount, price")
    .eq("profile_id", profileId).in("id", ids);
  if (error) throw error;
  if (!data || data.length !== ids.length) throw new Error("A selected service is not available at this clinic.");
  return data;
}

function clinicDepositSettings(profile: {
  payment_deposit_enabled?: boolean | null;
  deposit_amount_cents?: number | null;
  deposit_type?: string | null;
  deposit_percent?: number | string | null;
  deposit_per_booking?: boolean | null;
} | null) {
  return {
    enabled: !!profile?.payment_deposit_enabled,
    fixedCents: Math.max(0, Number(profile?.deposit_amount_cents ?? 0)),
    type: profile?.deposit_type === "percent" ? "percent" as const : "fixed" as const,
    percent: Number(profile?.deposit_percent ?? 0),
    perBooking: !!profile?.deposit_per_booking,
  };
}

function depositRequiredForProfile(profile: { payment_deposit_enabled?: boolean | null; require_deposit_to_confirm?: boolean | null } | null) {
  return !!profile && (!!profile.require_deposit_to_confirm || !!profile.payment_deposit_enabled);
}

function normaliseBookingPaymentChoice(
  profile: {
    payment_deposit_enabled?: boolean | null;
    require_deposit_to_confirm?: boolean | null;
    payment_card_capture_enabled?: boolean | null;
    allow_pay_in_clinic?: boolean | null;
    cash_only_balance?: boolean | null;
  } | null,
  choice?: PaymentChoice | null,
): PaymentChoice | null {
  const allowCashFull = profile?.allow_pay_in_clinic !== false;
  const cashBalanceOk = allowCashFull || !!profile?.cash_only_balance;
  // Card capture (no charge now) is only honoured when the clinic offers it
  // and the patient ticked the cancellation policy.
  if (choice?.mode === "card_capture") {
    if (profile?.payment_card_capture_enabled && choice.policyAgreed) {
      return { mode: "card_capture", method: "card", policyAgreed: true };
    }
    return null;
  }
  // Cash at the appointment: nothing is taken online and no card is stored.
  // Only honoured when the clinic explicitly allows paying in clinic; if they
  // only offer "deposit now + cash balance", upgrade to that instead.
  if (choice?.mode === "cash") {
    if (allowCashFull) return choice;
    if (cashBalanceOk && depositRequiredForProfile(profile)) return { mode: "cash_deposit", method: "card" };
    return null;
  }
  // Deposit now + cash balance: honoured only when the clinic takes deposits
  // AND accepts cash at the clinic; charged card-only like a normal deposit.
  if (choice?.mode === "cash_deposit") {
    if (depositRequiredForProfile(profile) && cashBalanceOk) return { mode: "cash_deposit", method: "card" };
    if (allowCashFull) return { mode: "cash", method: choice.method };
    return null;
  }
  // Deposits are mandatory whenever the clinic enables deposits, and deposits
  // must be card-only so Stripe can both charge today and save the card for file.
  if (choice?.mode === "deposit" || (depositRequiredForProfile(profile) && choice?.mode !== "full")) {
    return { mode: "deposit", method: "card" };
  }
  return choice ?? null;
}

export const requestMultiBooking = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      profileId: string;
      bookings: {
        treatmentId: string;
        durationMin: number;
        priceCents: number;
        sessionCount?: number;
        paymentPlan?: "full" | "split";
        clinicVisitId?: string | null;
      }[];

      locationId?: string | null;
      date: string;
      startTime: string;
      patientName: string;
      patientEmail: string;
      patientPhone?: string;
      patientDob?: string | null;
      patientAddress?: {
        line1?: string;
        line2?: string;
        city?: string;
        postcode?: string;
        country?: string;
      } | null;
      notes?: string;
      patientUserId?: string | null;
      practitionerId?: string | null;
      packagePurchases?: { packageId: string }[];
      paymentChoice?: PaymentChoice | null;
      discountCode?: string | null;
      addonIds?: string[];
      /** The treatments the patient explicitly picked (package auto-includes excluded). */
      explicitTreatmentIds?: string[];
      /** Per-package payment plan choice ("full" | "split"). */
      packagePlans?: Record<string, "full" | "split">;
    }) => input,
  )

  .handler(async ({ data }) => {
    if (!isFullName(data.patientName)) throw new Error(FULL_NAME_MESSAGE);
    data.patientName = cleanPatientName(data.patientName);
    const sb = publicClient();
    await assertPublicPaymentAccess(sb, data.profileId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("auto_confirm_bookings,require_account_to_book,slug,clinic_name,stripe_connect_account_id,stripe_connect_onboarding_status,payment_deposit_enabled,require_deposit_to_confirm,deposit_amount_cents,deposit_type,deposit_percent,deposit_per_booking,payment_card_full_enabled,payment_klarna_enabled,payment_clearpay_enabled,payment_pass_fees_to_customer,payment_surcharge_card_enabled,payment_surcharge_card_percent,payment_surcharge_bnpl_enabled,payment_surcharge_bnpl_percent,payment_surcharge_deposit_enabled,payment_surcharge_deposit_percent,stripe_fee_pass_to_patient,stripe_fee_bnpl_pass_to_patient,stripe_fee_card_percent,stripe_fee_card_fixed_cents,stripe_fee_bnpl_percent,stripe_fee_bnpl_fixed_cents,save_card_on_file,payment_card_capture_enabled,card_capture_policy_text,allow_pay_in_clinic,cash_only_balance")
      .eq("id", data.profileId)
      .maybeSingle();
    {
      const { assertNotDemoPatientBooking } = await import("./demo-guard.server");
      await assertNotDemoPatientBooking(data.profileId, data.patientEmail);
    }
    if (prof?.require_account_to_book && !data.patientUserId) {
      throw new Error("Please sign in to book — this clinic requires an account.");
    }
    const paymentTreatments = await getServicePaymentTreatments(data.profileId, data.bookings.map((b) => b.treatmentId));
    let paymentChoice = (paymentTreatments.every((t) => t.payment_mode === "pay_in_clinic") && !paymentTreatments.some((t) => t.service_payment_requirement === "full"))
      ? ({ mode: "cash", method: "card" } as PaymentChoice)
      : normaliseBookingPaymentChoice(prof, data.paymentChoice ?? null);
    const finalStatus = prof?.auto_confirm_bookings === false ? "pending" : "confirmed";
    const status = "pending";
    const { data: blk } = await sb
      .from("clinic_clients")
      .select("id")
      .eq("profile_id", data.profileId)
      .ilike("email", data.patientEmail)
      .eq("is_blocked", true)
      .maybeSingle();
    if (blk) throw new Error("Unable to book online. Please contact the clinic directly.");
    {
      const { assertOfferStillOpen } = await import("./limited-category.server");
      await assertOfferStillOpen(supabaseAdmin, data.profileId, {
        treatmentIds: data.bookings.map((b) => b.treatmentId),
        packageIds: (data.packagePurchases ?? []).map((p) => p.packageId),
      });
    }

    // Never trust the browser's prices: recompute every line from the
    // clinic's own settings (practitioner/location overrides, sale windows,
    // package prices, add-ons and promo/gift-card/points codes) and reject
    // the booking when a line doesn't match.
    const {
      treatmentListPrice,
      addonTotalCents,
      verifyDiscountCode,
      PriceMismatchError,
    } = await import("./booking-price.server");
    const expectedCents: number[] = await (async () => {
      const bookingIds = data.bookings.map((b) => b.treatmentId);
      const explicitIds = (data.explicitTreatmentIds ?? bookingIds).filter(Boolean);
      const packageIds = (data.packagePurchases ?? []).map((p) => p.packageId).filter(Boolean);
      const { data: pkgRows } = packageIds.length
        ? await supabaseAdmin
            .from("packages")
            .select("id, price, session_count, allow_split_payment, treatment_id, treatment_ids")
            .in("id", packageIds)
            .eq("profile_id", data.profileId)
        : { data: [] as unknown[] };
      const pkgs = (pkgRows ?? []) as Array<{
        id: string;
        price: number;
        session_count: number | null;
        allow_split_payment: boolean | null;
        treatment_id: string | null;
        treatment_ids: string[] | null;
      }>;
      const pkgTreatmentIds = (p: (typeof pkgs)[number]) => {
        const ids = (p.treatment_ids ?? []).filter(Boolean);
        return ids.length ? ids : p.treatment_id ? [p.treatment_id] : [];
      };
      // A package books as one price on its first covered line; the other
      // covered lines are free. Treatments the patient picked explicitly keep
      // their own price.
      const packageCoveredIds = new Set<string>();
      for (const p of pkgs) {
        for (const tid of pkgTreatmentIds(p)) if (!explicitIds.includes(tid)) packageCoveredIds.add(tid);
      }
      const pkgByTreatment = new Map<string, (typeof pkgs)[number]>();
      const zeroPricedIds = new Set<string>();
      const leftoverPackages: typeof pkgs = [];
      for (const p of pkgs) {
        const covered = pkgTreatmentIds(p).filter((tid) => packageCoveredIds.has(tid));
        const priceLine = covered.find((tid) => !pkgByTreatment.has(tid));
        if (priceLine) {
          pkgByTreatment.set(priceLine, p);
          for (const tid of covered) if (tid !== priceLine) zeroPricedIds.add(tid);
        } else {
          leftoverPackages.push(p);
          for (const tid of covered) zeroPricedIds.add(tid);
        }
      }
      const depositOverridesSplit =
        paymentChoice?.mode === "deposit" || paymentChoice?.mode === "cash_deposit";
      const leftoverPackageCents = Math.round(
        leftoverPackages.reduce((s, p) => {
          const sessions = Math.max(1, Number(p.session_count ?? 1));
          const useSplit =
            !depositOverridesSplit &&
            Boolean(p.allow_split_payment) &&
            sessions > 1 &&
            (data.packagePlans?.[p.id] ?? "full") === "split";
          return s + (useSplit ? Number(p.price ?? 0) / sessions : Number(p.price ?? 0));
        }, 0) * 100,
      );
      const addonCents = await addonTotalCents(
        supabaseAdmin,
        data.profileId,
        bookingIds,
        data.addonIds ?? [],
      );
      // Pass 1: pre-discount line prices, so fixed-amount codes can be capped
      // against the real cart total.
      const lineBase: number[] = [];
      for (const b of data.bookings) {
        const pkg = pkgByTreatment.get(b.treatmentId);
        if (pkg) lineBase.push(Number(pkg.price ?? 0));
        else if (zeroPricedIds.has(b.treatmentId)) lineBase.push(0);
        else {
          lineBase.push(
            await treatmentListPrice(supabaseAdmin, {
              profileId: data.profileId,
              treatmentId: b.treatmentId,
              locationId: data.locationId ?? null,
              practitionerId: data.practitionerId ?? null,
              useLocationPricing: true,
            }),
          );
        }
      }
      const totalBeforeDiscount =
        lineBase.reduce((s, v) => s + v, 0) + addonCents / 100 + leftoverPackageCents / 100;
      const disc = data.discountCode
        ? await verifyDiscountCode(supabaseAdmin, {
            slug: prof?.slug ?? "",
            code: data.discountCode,
            treatmentIds: bookingIds,
            packageIds,
            totalPounds: totalBeforeDiscount,
            patientUserId: data.patientUserId ?? null,
            appointmentDate: data.date,
          })
        : null;
      // Pass 2: apply the code per applicable line, exactly as the page does.
      return data.bookings.map((b, i) => {
        const pkg = pkgByTreatment.get(b.treatmentId);
        let price = lineBase[i];
        if (!pkg && !zeroPricedIds.has(b.treatmentId) && disc && disc.appliesTo.includes(b.treatmentId)) {
          const off = disc.kind === "percent" ? price * (disc.amount / 100) : disc.amount;
          price = Math.max(0, price - Math.min(off, price));
        }
        return Math.round(price * 100) + (i === 0 ? addonCents + leftoverPackageCents : 0);
      });
    })();
    for (let i = 0; i < data.bookings.length; i++) {
      if (Math.abs(expectedCents[i] - Math.round(data.bookings[i].priceCents)) > 1) {
        throw new PriceMismatchError();
      }
    }
    const serverTotalCents = expectedCents.reduce((s, v) => s + v, 0);
    const servicePaymentLines = data.bookings.map((b, index) => {
      const t = paymentTreatments.find((t) => t.id === b.treatmentId);
      return {
        amountCents: expectedCents[index] ?? 0,
        requirement: t?.service_payment_requirement,
        depositAmount: t?.deposit_amount ?? null,
        defaultBaseCents: Math.round(Number(t?.price ?? 0) * 100),
      };
    });
    paymentChoice = enforceServicePaymentChoice(paymentChoice, servicePaymentLines, clinicDepositSettings(prof)) as PaymentChoice | null;

    // Idempotency: if the exact same multi-booking (same clinic, patient email,
    // date + start time, and treatment ids) was submitted in the last 5 minutes,
    // return the existing appointments instead of duplicating them.
    {
      const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const treatmentIds = data.bookings.map((b) => b.treatmentId);
      const { data: recent } = await sb
        .from("appointments")
        .select("id, treatment_id, start_time, status, payment_status, payment_hold_expires_at")
        .eq("profile_id", data.profileId)
        .eq("scheduled_date", data.date)
        .in("treatment_id", treatmentIds)
        .ilike("patient_email", data.patientEmail)
        .gte("created_at", cutoff)
        .neq("status", "cancelled");
      if (recent && recent.length >= data.bookings.length) {
        const existing = recent
          .filter((r) => treatmentIds.includes(r.treatment_id as string))
          .slice(0, data.bookings.length)
          .map((r) => ({ id: r.id as string, treatmentId: r.treatment_id as string }));
        if (existing.length === data.bookings.length) {
          const unpaidBooking = recent
            .filter((r) => existing.some((e) => e.id === (r.id as string)))
            .every((r) => r.payment_status !== "paid");
          if (unpaidBooking && bookingNeedsStripePayment(prof, paymentChoice, serverTotalCents / 100)) {
            await supabaseAdmin
              .from("appointments")
              .update({ status: "cancelled", payment_hold_expires_at: null } as never)
              .in("id", existing.map((e) => e.id))
              .neq("payment_status", "paid");
            // Void the Stripe session/intent already issued for the superseded
            // appointments so only the new one can be paid.
            if (prof?.stripe_connect_account_id) {
              try {
                const { voidOpenBookingPayments } = await import("./stripe.server");
                await voidOpenBookingPayments({
                  accountId: prof.stripe_connect_account_id,
                  appointmentIds: existing.map((e) => e.id),
                });
              } catch (e) {
                console.error("[requestMultiBooking] voiding superseded payment failed", e);
              }
            }
          } else {
            return { appointments: existing, consents: [], medicalForms: [], packagePurchases: [], checkoutUrl: null, embeddedPayment: null };
          }
        }
      }
    }

    // Double-booking guard for the whole chain of back-to-back appointments.
    const { assertSlotAvailable, lostBookingRace, SLOT_TAKEN_MESSAGE } = await import("./booking-conflict.server");
    const multiRanges: { start: string; end: string }[] = [];
    {
      let c = data.startTime;
      for (const b of data.bookings) {
        const e = addMinutesToTime(c, b.durationMin);
        multiRanges.push({ start: c, end: e });
        c = e;
      }
    }
    // Pre-check only when a practitioner was chosen (scoped to them); the
    // race check below verifies each line against its assigned practitioner.
    // A prescriber clinic day has its own places, so those lines are checked
    // against that day (below) instead of the ordinary diary.
    const isClinicLine = (i: number) => Boolean(data.bookings[i]?.clinicVisitId);
    if (data.practitionerId) {
      await assertSlotAvailable({
        admin: supabaseAdmin,
        profileId: data.profileId,
        date: data.date,
        ranges: multiRanges
          .filter((_, i) => !isClinicLine(i))
          .map((r) => ({ ...r, practitionerId: data.practitionerId })),
        locationId: data.locationId ?? null,
      });
    }
    const clinicLines = data.bookings
      .filter((b) => b.clinicVisitId)
      .map((b) => ({ treatmentId: b.treatmentId, clinicVisitId: b.clinicVisitId as string }));
    const clinicCheck = async (excludeIds: string[]) => {
      if (clinicLines.length === 0) return true;
      const { clinicVisitStartOpen } = await import("./clinic-visit-slots.server");
      return clinicVisitStartOpen({
        admin: supabaseAdmin,
        sb,
        profileId: data.profileId,
        date: data.date,
        startTime: data.startTime,
        locationId: data.locationId ?? null,
        practitionerId: data.practitionerId ?? null,
        lines: clinicLines,
        treatmentIds: data.bookings.map((b) => b.treatmentId),
        totalDuration: data.bookings.reduce((sum, b) => sum + Number(b.durationMin || 0), 0),
        excludeIds,
      });
    };
    if (!(await clinicCheck([]))) throw new Error(SLOT_TAKEN_MESSAGE);

    let cursor = data.startTime;
    const created: { id: string; treatmentId: string }[] = [];
    const assignedRanges: { start: string; end: string; practitionerId: string | null }[] = [];
    const consents: { token: string; consent_template_id: string }[] = [];
    let firstAssignedPractitionerId: string | null = null;
    // Check the patient's practitioner choice once, before writing anything,
    // so a bad choice can never leave half a booking (or a deposit on the
    // wrong person's Stripe account).
    const { validateChosenPractitioner } = await import("./practitioner-assign.server");
    const validatedPractitionerId = await validateChosenPractitioner(sb, {
      profileId: data.profileId,
      practitionerId: data.practitionerId ?? null,
      treatmentIds: data.bookings.map((b) => b.treatmentId),
      requireAll: false,
    });
    const { practitionerOffersTreatments } = await import("./practitioner-assign.server");
    for (const [bi, b] of data.bookings.entries()) {

      const id = crypto.randomUUID();
      const end = addMinutesToTime(cursor, b.durationMin);
      const sessionCount = Math.max(1, Number(b.sessionCount ?? 1));
      const serverLinePrice = expectedCents[bi] / 100;
      const fullRequired = paymentTreatments.find((t) => t.id === b.treatmentId)?.service_payment_requirement === "full";
      const splitPlan = !fullRequired && b.paymentPlan === "split";
      const paymentNote = sessionCount > 1
        ? splitPlan
          ? `Payment plan: Pay over ${sessionCount} appointments (£${(serverLinePrice / sessionCount).toFixed(2)} per appointment)`
          : `Payment plan: Pay in full for ${sessionCount} appointments`
        : null;
      const appointmentNotes = [data.notes, paymentNote].filter(Boolean).join("\n") || null;
      // The patient's choice was validated up front (before any row was
      // written) — it is never swapped for someone else.
      const chosenPractitionerId =
        validatedPractitionerId &&
        (await practitionerOffersTreatments(sb, data.profileId, validatedPractitionerId, [b.treatmentId]))
          ? validatedPractitionerId
          : null;
      const assignedPractitionerId =
        chosenPractitionerId ??
        (await resolveBookingPractitioner(sb, {
          profileId: data.profileId,
          date: data.date,
          startTime: cursor,
          endTime: end,
          locationId: data.locationId ?? null,
          treatmentIds: [b.treatmentId],
        }));
      const { error } = await sb.from("appointments").insert({
        id,
        profile_id: data.profileId,
        treatment_id: b.treatmentId,
        location_id: data.locationId ?? null,
        practitioner_id: (firstAssignedPractitionerId ??= assignedPractitionerId ?? null, assignedPractitionerId),
        scheduled_date: data.date,
        start_time: cursor,
        end_time: end,
        patient_name: data.patientName,
        patient_email: data.patientEmail,
        patient_phone: data.patientPhone ?? null,
        patient_dob: data.patientDob ?? null,
        patient_address: data.patientAddress ?? null,
        patient_user_id: data.patientUserId ?? null,
        clinic_visit_id: b.clinicVisitId ?? null,
        notes: appointmentNotes,
        status,
        payment_status: "pending",
        base_amount: serverLinePrice,
        total_amount: sessionCount > 1 && splitPlan
          ? serverLinePrice / sessionCount
          : serverLinePrice,
      } as never);


      if (error) throw new Error(error.message);
      created.push({ id, treatmentId: b.treatmentId });
      assignedRanges.push({ start: cursor, end, practitionerId: assignedPractitionerId ?? null });

      const { data: links } = await sb
        .from("treatment_consents")
        .select("consent_template_id")
        .eq("treatment_id", b.treatmentId);
      if (links && links.length > 0) {
        const templateIds = links.map((l) => l.consent_template_id);
        const { data: inserted, error: cErr } = await sb.rpc("create_appointment_consents", {
          p_appointment_id: id,
          p_template_ids: templateIds,
        });
        if (cErr) throw new Error(cErr.message);
        consents.push(...((inserted ?? []) as { token: string; consent_template_id: string }[]));
      }

      cursor = end;
    }

    if (
      (await lostBookingRace({
        admin: supabaseAdmin,
        profileId: data.profileId,
        date: data.date,
        ranges: assignedRanges.filter((_, i) => !isClinicLine(i)),
        ownIds: created.map((c) => c.id),
        locationId: data.locationId ?? null,
      })) ||
      !(await clinicCheck(created.map((c) => c.id)))
    ) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: "cancelled", payment_hold_expires_at: null } as never)
        .in("id", created.map((c) => c.id));
      throw new Error(SLOT_TAKEN_MESSAGE);
    }


    // The DB trigger create_appointment_medical_forms generated rows on insert;
    // return their tokens so the confirmation page can link the patient straight
    // into completing them. Identical forms across the services in this booking
    // are collapsed to one so the patient only fills it in once.
    const apptIds = created.map((c) => c.id);
    try {
      const { dedupeBookingMedicalForms } = await import("./booking-forms.server");
      await dedupeBookingMedicalForms(apptIds);
    } catch (e) { console.error("[requestMultiBooking] form dedupe failed", e); }
    const medicalForms: { token: string; appointment_id: string; template_name: string | null }[] = [];
    if (apptIds.length > 0) {
      const { data: forms } = await supabaseAdmin
        .from("appointment_medical_forms")
        .select("token, appointment_id, medical_form_templates(name)")
        .in("appointment_id", apptIds);
      for (const f of forms ?? []) {
        medicalForms.push({
          token: f.token as string,
          appointment_id: f.appointment_id as string,
          template_name: (f as { medical_form_templates?: { name?: string } | null }).medical_form_templates?.name ?? null,
        });
      }
    }

    // Persist package purchases (session 1 = the appointment we just booked; remaining sessions tracked here)
    const packagePurchases: { id: string; packageId: string; sessionsRemaining: number }[] = [];
    if (data.packagePurchases && data.packagePurchases.length > 0) {
      const pkgIds = data.packagePurchases.map((p) => p.packageId);
      const { data: pkgs } = await supabaseAdmin
        .from("packages")
        .select("id, name, session_count, expiry_days, treatment_id, treatment_ids")
        .in("id", pkgIds);
      const linkedAppts = new Set<string>();
      for (const p of data.packagePurchases) {
        const meta = (pkgs ?? []).find((x) => x.id === p.packageId);
        const sessions = Math.max(1, Number(meta?.session_count ?? 1));
        const remaining = Math.max(0, sessions - 1);
        const expDays = (meta?.expiry_days as number | null) ?? null;
        const expiresAt = expDays
          ? new Date(Date.now() + expDays * 24 * 60 * 60 * 1000).toISOString()
          : null;
        const purchaseId = crypto.randomUUID();
        const { error: purchErr } = await supabaseAdmin.from("package_purchases").insert({
          id: purchaseId,
          package_id: p.packageId,
          patient_email: data.patientEmail,
          sessions_remaining: remaining,
          expires_at: expiresAt,
          status: "active",
        } as never);
        if (purchErr) throw new Error(purchErr.message);
        // Count the claim against any limited-time allocation
        await (supabaseAdmin as never as { rpc: (n: string, a: Record<string, unknown>) => Promise<unknown> })
          .rpc("increment_package_claim", { p_package_id: p.packageId });
        packagePurchases.push({ id: purchaseId, packageId: p.packageId, sessionsRemaining: remaining });
        // Show the package (not just its first treatment) on the booking.
        const pkgTreatments = [
          (meta as { treatment_id?: string | null } | undefined)?.treatment_id,
          ...(((meta as { treatment_ids?: string[] | null } | undefined)?.treatment_ids) ?? []),
        ].filter(Boolean) as string[];
        const target =
          created.find((c) => !linkedAppts.has(c.id) && pkgTreatments.includes(c.treatmentId)) ??
          (data.packagePurchases.length === 1 ? created.find((c) => !linkedAppts.has(c.id)) : undefined);
        if (target && (meta as { name?: string } | undefined)?.name) {
          linkedAppts.add(target.id);
          await supabaseAdmin
            .from("appointments")
            .update({
              package_purchase_id: purchaseId,
              treatment_name_snapshot: (meta as { name: string }).name,
            } as never)
            .eq("id", target.id);
        }
      }
    }

    let payment: BookingPaymentResult | null = null;
    const payNotes: { waived?: boolean } = {};
    try {
      const totalAmount = serverTotalCents / 100;
      payment = await maybeCreateBookingCheckout({
        // The deposit always follows the practitioner the patient chose.
        profile: await resolvePayoutProfile(prof, data.profileId, validatedPractitionerId ?? firstAssignedPractitionerId ?? null),
        appointmentIds: created.map((c) => c.id),
        totalAmount,
        patientEmail: data.patientEmail,
        description: `Booking with ${prof?.clinic_name ?? "clinic"}`,
        choice: paymentChoice,
        servicePaymentLines,
        notes: payNotes,
        dedupeKey: bookingDedupeKey({
          profileId: data.profileId,
          patientEmail: data.patientEmail,
          date: data.date,
          startTime: data.startTime,
          treatmentIds: data.bookings.map((b) => b.treatmentId),
        }),
      });

    } catch (e) {
      console.error("[requestMultiBooking] checkout failed", e);
      if (bookingNeedsStripePayment(prof, paymentChoice, serverTotalCents / 100) && created.length > 0) {
        await supabaseAdmin
          .from("appointments")
          .update({ status: "cancelled", payment_hold_expires_at: null } as never)
          .in("id", created.map((c) => c.id));
        throw new Error("Card payment could not be started. Please try again — your appointments have not been confirmed.");
      }
    }
    if (!payment && !payNotes.waived && bookingNeedsStripePayment(prof, paymentChoice, serverTotalCents / 100) && created.length > 0) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: "cancelled", payment_hold_expires_at: null } as never)
        .in("id", created.map((c) => c.id))
        .eq("status", "pending")
        .eq("payment_status", "pending");
      throw new Error("Card payment could not be started. Please try again — your appointments have not been confirmed.");
    }
    // Slot hold while patient completes Stripe payment; abandoned bookings
    // auto-release when the hold expires (see getDayAvailability filter).
    if (payment && created.length > 0) {
      const holdUntil = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      await supabaseAdmin
        .from("appointments")
        .update({
          status: "pending",
          payment_hold_expires_at: holdUntil,
          // Remember the payment reference so reconciliation can find the
          // right Stripe account even when it belongs to a team member.
          ...(payment.kind === "embedded"
            ? { stripe_payment_intent_id: payment.paymentIntentId }
            : {}),
        } as never)
        .in("id", created.map((c) => c.id));
    }

    // No Stripe payment required: promote from the placeholder "pending" state
    // to the practitioner's normal status so the new-booking trigger fires.
    if (!payment && created.length > 0) {
      await supabaseAdmin
        .from("appointments")
        .update({ status: finalStatus } as never)
        .in("id", created.map((c) => c.id));
    }

    // Non-payment bookings should still receive confirmations. Payment bookings
    // are confirmed by the webhook after money is taken.
    if (!payment && data.patientEmail && created.length > 0) {
      try {
        const { sendBookingConfirmationEmails } = await import("@/lib/email/send.server");
        await sendBookingConfirmationEmails(created.map((c) => c.id));
      } catch (e) { console.error("[requestMultiBooking] email failed", e); }
    }

    const checkoutUrl = payment?.kind === "hosted" ? payment.checkoutUrl : null;
    const embeddedPayment = payment?.kind === "embedded" ? payment : null;
    return { appointments: created, consents, medicalForms, packagePurchases, checkoutUrl, embeddedPayment };

  });



