import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { membershipsEnabled } from "@/lib/feature-flags";

const NOT_LIVE = "Memberships are not available for this clinic yet.";

/**
 * Patients can't read another clinic's `profiles` row under RLS, so patient-side
 * lookups by public slug go through the admin client (read-only, narrow select).
 */
async function clinicBySlug(slug: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id, slug, clinic_name, full_name, stripe_connect_account_id")
    .ilike("slug", slug)
    .maybeSingle();
  return data as {
    id: string;
    slug: string | null;
    clinic_name: string | null;
    full_name: string | null;
    stripe_connect_account_id: string | null;
  } | null;
}

async function __activeProfileId(supabase: any, userId: string) {
  const { activeProfileId } = await import("./clinic-context.server");
  return (await activeProfileId(supabase, userId)) ?? "00000000-0000-0000-0000-000000000000";
}

async function getProfile(supabase: any, userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("id, slug, clinic_name, full_name, stripe_connect_account_id")
    .eq("id", await __activeProfileId(supabase, userId))
    .single();
  return data as {
    id: string;
    slug: string | null;
    clinic_name: string | null;
    full_name: string | null;
    stripe_connect_account_id: string | null;
  } | null;
}

const planSchema = z.object({
  id: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^[0-9a-f-]{36}$/i.test(v), "Invalid uuid"),
  name: z.string().min(2).max(120),
  description: z.string().max(2000).nullish(),
  priceCents: z.number().int().min(100),
  interval: z.enum(["month", "year"]).default("month"),
  treatmentFrequencyMonths: z.number().int().min(1).max(36).default(1),
  minCommitmentMonths: z.number().int().min(0).max(36).default(0),
  creditCents: z.number().int().min(0).default(0),
  spendMode: z.enum(["any", "restricted", "manual"]).default("any"),
  eligibleTreatmentIds: z.array(z.string().uuid()).nullish(),
  includedTreatments: z
    .array(z.object({ treatment_id: z.string().uuid(), quantity: z.number().int().min(1) }))
    .default([]),
  discountPercent: z.number().min(0).max(100).nullish(),
  perks: z.string().max(2000).nullish(),
  termsText: z.string().max(20000).nullish(),
  termsCheckboxes: z
    .array(z.object({ label: z.string().min(1).max(500), required: z.boolean().default(true) }))
    .default([]),
  flexibleBooking: z.boolean().default(false),
  rolloverIncluded: z.boolean().default(false),
  active: z.boolean().default(true),
});

// ============= Practitioner: plan management =============

export const listMembershipPlans = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile || !membershipsEnabled(profile.slug)) return [];
    const { data, error } = await context.supabase
      .from("membership_plans")
      .select("*")
      .eq("profile_id", profile.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data ?? [];
  });

export const saveMembershipPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => planSchema.parse(input))
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) throw new Error("Profile not found");
    if (!membershipsEnabled(profile.slug)) throw new Error(NOT_LIVE);
    if (!profile.stripe_connect_account_id) {
      throw new Error("Connect your Stripe account first (Dashboard → Payments).");
    }
    if (data.spendMode === "restricted" && !(data.eligibleTreatmentIds ?? []).length) {
      throw new Error("Pick which treatments the credit can be spent on.");
    }

    const row = {
      profile_id: profile.id,
      name: data.name.trim(),
      description: data.description?.trim() || null,
      price_cents: Math.round(data.priceCents),
      interval: data.interval,
      treatment_frequency_months: data.treatmentFrequencyMonths,
      min_commitment_months: data.minCommitmentMonths,
      credit_cents: Math.round(data.creditCents),
      spend_mode: data.spendMode,
      eligible_treatment_ids: data.spendMode === "restricted" ? (data.eligibleTreatmentIds ?? []) : null,
      included_treatments: data.includedTreatments,
      discount_percent: data.discountPercent ?? null,
      perks: data.perks?.trim() || null,
      terms_text: data.termsText?.trim() || null,
      terms_checkboxes: data.termsCheckboxes,
      flexible_booking: data.flexibleBooking,
      rollover_included: data.rolloverIncluded,
      active: data.active,
    };

    let planId = data.id;
    if (planId) {
      const { error } = await context.supabase
        .from("membership_plans")
        .update(row as never)
        .eq("id", planId)
        .eq("profile_id", profile.id);
      if (error) throw error;
    } else {
      const { data: inserted, error } = await context.supabase
        .from("membership_plans")
        .insert(row as never)
        .select("id")
        .single();
      if (error) throw error;
      planId = (inserted as { id: string }).id;
    }

    // Sync the recurring price on the connected account.
    const { ensureMembershipPrice } = await import("./stripe.server");
    const priceId = await ensureMembershipPrice({
      accountId: profile.stripe_connect_account_id,
      planId: planId!,
      name: data.name.trim(),
      amountCents: data.priceCents,
      interval: data.interval,
    });
    await context.supabase
      .from("membership_plans")
      .update({ stripe_price_id: priceId } as never)
      .eq("id", planId!)
      .eq("profile_id", profile.id);

    return { id: planId, stripe_price_id: priceId };
  });

export const deleteMembershipPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; mode?: "hide" | "delete" }) => input)
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) throw new Error("Profile not found");
    if (!membershipsEnabled(profile.slug)) throw new Error(NOT_LIVE);
    const hide = data.mode === "hide";
    if (!hide) {
      // Permanent removal is only safe when nobody has ever been on the plan —
      // otherwise we'd orphan billing history, so fall back to hiding it.
      const { count } = await context.supabase
        .from("patient_memberships")
        .select("id", { count: "exact", head: true })
        .eq("plan_id", data.id)
        .eq("profile_id", profile.id);
      if ((count ?? 0) > 0) {
        const { error } = await context.supabase
          .from("membership_plans")
          .update({ active: false } as never)
          .eq("id", data.id)
          .eq("profile_id", profile.id);
        if (error) throw error;
        return { ok: true, deleted: false as const };
      }
      const { error } = await context.supabase
        .from("membership_plans")
        .delete()
        .eq("id", data.id)
        .eq("profile_id", profile.id);
      if (error) throw error;
      return { ok: true, deleted: true as const };
    }
    // Soft-delete so existing subscribers keep their history; the plan just
    // stops being sold.
    const { error } = await context.supabase
      .from("membership_plans")
      .update({ active: false } as never)
      .eq("id", data.id)
      .eq("profile_id", profile.id);
    if (error) throw error;
    return { ok: true, deleted: false as const };
  });

export const reorderMembershipPlans = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { ids: string[] }) => input)
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) throw new Error("Profile not found");
    if (!membershipsEnabled(profile.slug)) throw new Error(NOT_LIVE);
    await Promise.all(
      data.ids.map((id, i) =>
        context.supabase
          .from("membership_plans")
          .update({ sort_order: i } as never)
          .eq("id", id)
          .eq("profile_id", profile.id),
      ),
    );
    return { ok: true };
  });

// ============= Practitioner: member management =============

export const listMemberships = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile || !membershipsEnabled(profile.slug)) return [];
    { const { syncMembershipCredits } = await import("./membership-credit-sync.server");
      await syncMembershipCredits({ profileId: profile.id }); }
    const { data, error } = await context.supabase
      .from("patient_memberships")
      .select("*, membership_plans(name, price_cents, interval, credit_cents)")
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return data ?? [];
  });

export const setMembershipStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; action: "pause" | "resume" | "cancel" }) => input)
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) throw new Error("Profile not found");
    if (!membershipsEnabled(profile.slug)) throw new Error(NOT_LIVE);
    const { data: m } = await context.supabase
      .from("patient_memberships")
      .select("id, status, stripe_subscription_id")
      .eq("id", data.id)
      .eq("profile_id", profile.id)
      .maybeSingle();
    const membership = m as { id: string; status: string; stripe_subscription_id: string | null } | null;
    if (!membership) throw new Error("Membership not found");

    const accountId = profile.stripe_connect_account_id;
    if (membership.stripe_subscription_id && accountId) {
      const stripe = await import("./stripe.server");
      if (data.action === "cancel") {
        await stripe.cancelConnectedSubscription(accountId, membership.stripe_subscription_id);
      } else if (data.action === "pause") {
        await stripe.pauseConnectedSubscription(accountId, membership.stripe_subscription_id);
      } else {
        await stripe.resumeConnectedSubscription(accountId, membership.stripe_subscription_id);
      }
    }

    const status = data.action === "cancel" ? "cancelled" : data.action === "pause" ? "paused" : "active";
    const { error } = await context.supabase
      .from("patient_memberships")
      .update({ status, updated_at: new Date().toISOString() } as never)
      .eq("id", data.id)
      .eq("profile_id", profile.id);
    if (error) throw error;
    return { ok: true, status };
  });

// Manually adjust a patient's credit pot (top-up, goodwill, correction).
export const adjustPatientCredit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { patientUserId: string; deltaCents: number; note?: string }) => input,
  )
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) throw new Error("Profile not found");
    if (!membershipsEnabled(profile.slug)) throw new Error(NOT_LIVE);
    const delta = Math.round(data.deltaCents);
    if (!delta) throw new Error("Enter a non-zero amount");
    if (Math.abs(delta) > 1_000_000) throw new Error("Amount too large");

    // Guard: the patient must have a membership or credit history with this clinic.
    const { data: link } = await context.supabase
      .from("patient_memberships")
      .select("id")
      .eq("profile_id", profile.id)
      .eq("patient_user_id", data.patientUserId)
      .limit(1);
    const { data: ledgerRows } = await context.supabase
      .from("patient_credit_ledger")
      .select("id")
      .eq("clinic_profile_id", profile.id)
      .eq("patient_user_id", data.patientUserId)
      .limit(1);
    if (!(link ?? []).length && !(ledgerRows ?? []).length) {
      throw new Error("This patient has no membership or credit with your clinic yet.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("patient_credit_ledger").insert({
      patient_user_id: data.patientUserId,
      clinic_profile_id: profile.id,
      delta_pennies: delta,
      reason: "membership_adjustment",
      note: data.note?.trim() || "Manual adjustment by clinic",
    } as never);
    if (error) throw error;
    return { ok: true };
  });

export const getPatientCreditForClinic = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { patientUserId: string }) => input)
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile || !membershipsEnabled(profile.slug)) return { balanceCents: 0 };
    { const { syncMembershipCredits } = await import("./membership-credit-sync.server");
      await syncMembershipCredits({ profileId: profile.id, patientUserId: data.patientUserId }); }
    const { data: rows } = await context.supabase
      .from("patient_credit_ledger")
      .select("delta_pennies")
      .eq("clinic_profile_id", profile.id)
      .eq("patient_user_id", data.patientUserId);
    const balance = (rows ?? []).reduce(
      (s: number, r: { delta_pennies: number }) => s + Number(r.delta_pennies),
      0,
    );
    return { balanceCents: balance };
  });

// ============= Patient: browse & subscribe =============

export const listPublicMembershipPlans = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => input)
  .handler(async ({ data }) => {
    if (!membershipsEnabled(data.slug)) {
      return { clinicName: null as string | null, plans: [] as never[] };
    }
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const { createClient } = await import("@supabase/supabase-js");
    const pub = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data: profile, error: profileError } = await pub
      .rpc("get_public_profile_by_slug", { p_slug: data.slug.toLowerCase() })
      .maybeSingle();
    if (profileError || !profile) return { clinicName: null as string | null, heroTitle: null as string | null, heroSubtitle: null as string | null, plans: [] as never[] };
    const { data: plans } = await pub
      .from("membership_plans")
      .select("id, name, description, price_cents, interval, credit_cents, spend_mode, discount_percent, perks, included_treatments, terms_text, terms_checkboxes, treatment_frequency_months, min_commitment_months, flexible_booking, rollover_included")
      .eq("profile_id", (profile as { id: string }).id)
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .order("price_cents", { ascending: true });

    // Resolve the names/prices of any treatments included in each plan so the
    // public page can show exactly what a member gets, not just a count.
    const planRows = (plans ?? []) as Array<{
      included_treatments: unknown;
      [k: string]: unknown;
    }>;
    const ids = new Set<string>();
    for (const p of planRows) {
      const list = Array.isArray(p.included_treatments) ? p.included_treatments : [];
      for (const t of list as Array<{ treatment_id?: string }>) {
        if (t?.treatment_id) ids.add(t.treatment_id);
      }
    }
    let treatmentMap: Record<string, { name: string; price_cents: number | null }> = {};
    if (ids.size > 0) {
      const { data: treatments } = await pub
        .from("treatments")
        .select("id, name, price")
        .in("id", Array.from(ids));
      treatmentMap = Object.fromEntries(
        ((treatments ?? []) as Array<{ id: string; name: string; price: number | null }>).map((t) => [
          t.id,
          { name: t.name, price_cents: t.price == null ? null : Math.round(Number(t.price) * 100) },
        ]),
      );
    }
    const enriched = planRows.map((p) => {
      const list = (Array.isArray(p.included_treatments) ? p.included_treatments : []) as Array<{
        treatment_id?: string;
        quantity?: number;
      }>;
      return {
        ...p,
        includedTreatmentDetails: list
          .filter((t) => t?.treatment_id && treatmentMap[t.treatment_id])
          .map((t) => ({
            treatment_id: t.treatment_id!,
            quantity: Number(t.quantity ?? 1),
            name: treatmentMap[t.treatment_id!]!.name,
            price_cents: treatmentMap[t.treatment_id!]!.price_cents,
          })),
      };
    });

    return {
      clinicName:
        (profile as { clinic_name?: string | null; full_name?: string | null }).clinic_name ??
        (profile as { full_name?: string | null }).full_name ??
        null,
      heroTitle: (profile as { membership_hero_title?: string | null }).membership_hero_title || null,
      heroSubtitle: (profile as { membership_hero_subtitle?: string | null }).membership_hero_subtitle || null,
      plans: enriched as never[],
    };
  });

// The signed-in patient's memberships + credit balance for one clinic slug.
export const getMyMembershipForClinic = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { slug: string }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (!membershipsEnabled(data.slug)) return { memberships: [], balanceCents: 0 };
    const profile = await clinicBySlug(data.slug);
    if (!profile) return { memberships: [], balanceCents: 0 };
    const profileId = (profile as { id: string }).id;
    { const { syncMembershipCredits } = await import("./membership-credit-sync.server");
      await syncMembershipCredits({ profileId, patientUserId: userId }); }

    const [{ data: memberships }, { data: ledger }] = await Promise.all([
      supabase
        .from("patient_memberships")
        .select("id, status, current_period_end, created_at, membership_plans(name, price_cents, interval, credit_cents, perks, discount_percent)")
        .eq("profile_id", profileId)
        .eq("patient_user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("patient_credit_ledger")
        .select("delta_pennies")
        .eq("clinic_profile_id", profileId)
        .eq("patient_user_id", userId),
    ]);
    const balanceCents = (ledger ?? []).reduce(
      (s: number, r: { delta_pennies: number }) => s + Number(r.delta_pennies),
      0,
    );
    return { memberships: memberships ?? [], balanceCents };
  });

export const subscribeToMembershipPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { slug: string; planId: string; acceptedCheckboxes?: string[] }) => input,
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (!membershipsEnabled(data.slug)) throw new Error(NOT_LIVE);
    const p = await clinicBySlug(data.slug);
    if (!p?.stripe_connect_account_id) throw new Error("This clinic can't take memberships yet.");

    const { data: planRow } = await supabase
      .from("membership_plans")
      .select("id, name, price_cents, interval, stripe_price_id, active, terms_text, terms_checkboxes")
      .eq("id", data.planId)
      .eq("profile_id", p.id)
      .maybeSingle();
    const plan = planRow as {
      id: string; name: string; price_cents: number;
      interval: "month" | "year"; stripe_price_id: string | null; active: boolean;
      terms_text: string | null;
      terms_checkboxes: Array<{ label: string; required?: boolean }> | null;
    } | null;
    if (!plan?.active) throw new Error("This plan is no longer available.");

    // Already subscribed to this plan?
    const { data: existing } = await supabase
      .from("patient_memberships")
      .select("id, status")
      .eq("plan_id", plan.id)
      .eq("patient_user_id", userId)
      .in("status", ["active", "paused"])
      .maybeSingle();
    if (existing) throw new Error("You're already subscribed to this plan.");

    // ---- Terms & conditions -------------------------------------------------
    const boxes = (plan.terms_checkboxes ?? []) as Array<{ label: string; required?: boolean }>;
    const accepted = new Set((data.acceptedCheckboxes ?? []).map((l) => String(l)));
    const missing = boxes.filter((b) => b.required !== false && !accepted.has(b.label));
    const hasTerms = !!(plan.terms_text?.trim() || boxes.length);
    if (hasTerms) {
      if (missing.length) throw new Error("Please agree to all the required terms first.");
      const email = (context.claims as { email?: string } | undefined)?.email ?? null;
      const { data: client } = await supabase
        .from("clinic_clients")
        .select("id")
        .eq("profile_id", p.id)
        .ilike("email", email ?? "___none___")
        .maybeSingle();
      // If they re-open checkout for the same plan, don't log the agreement
      // again — one record per plan per patient per 30 minutes.
      const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const { data: recentAcceptance } = await supabase
        .from("membership_terms_acceptances")
        .select("id")
        .eq("plan_id", plan.id)
        .eq("patient_user_id", userId)
        .gte("accepted_at", since)
        .maybeSingle();

      if (!recentAcceptance) await supabase.from("membership_terms_acceptances").insert({
        clinic_profile_id: p.id,
        plan_id: plan.id,
        patient_user_id: userId,
        client_id: (client as { id: string } | null)?.id ?? null,
        patient_email: email,
        plan_name: plan.name,
        terms_text: plan.terms_text,
        checkbox_items: boxes.map((b) => ({
          label: b.label,
          required: b.required !== false,
          agreed: accepted.has(b.label),
        })),
      } as never);

      if (email && !recentAcceptance) {
        const { getPractitionerBranding, tryEnqueueAppEmail } = await import("./email/send.server");
        const branding = await getPractitionerBranding(p.id);
        await tryEnqueueAppEmail({
          templateName: "membership-terms",
          recipientEmail: email,
          messageId: `membership-terms-${plan.id}-${userId}-${Date.now()}`,
          templateData: {
            profileId: p.id,
            clinicName: p.clinic_name || branding.clinicName || p.full_name || "Your clinic",
            planName: plan.name,
            termsText: plan.terms_text,
            checkboxes: boxes.map((b) => b.label),
            acceptedAt: new Date().toLocaleString("en-GB", { timeZone: "Europe/London" }),
            logoUrl: branding.logoUrl,
            brandColor: branding.brandColor,
          },
        });
      }
    }


    let priceId = plan.stripe_price_id;
    if (!priceId) {
      const { ensureMembershipPrice } = await import("./stripe.server");
      priceId = await ensureMembershipPrice({
        accountId: p.stripe_connect_account_id,
        planId: plan.id,
        name: plan.name,
        amountCents: plan.price_cents,
        interval: plan.interval,
      });
      await supabase
        .from("membership_plans")
        .update({ stripe_price_id: priceId } as never)
        .eq("id", plan.id);
    }

    const email = (context.claims as { email?: string } | undefined)?.email ?? undefined;
    const origin = `https://modobook.uk`;
    const { createMembershipCheckoutSession } = await import("./stripe.server");
    const session = await createMembershipCheckoutSession({
      accountId: p.stripe_connect_account_id,
      priceId,
      successUrl: `${origin}/m/${data.slug}/memberships?joined=1`,
      cancelUrl: `${origin}/m/${data.slug}/memberships`,
      customerEmail: email,
      metadata: {
        kind: "membership",
        plan_id: plan.id,
        profile_id: p.id,
        patient_user_id: userId,
      },
    });
    return { url: session.url };
  });

// ============= Checkout: credit preview & redemption =============

// How much of the signed-in patient's credit pot can be applied to this
// booking. Respects the plan's spend mode (any / restricted / manual).
export const previewMembershipCredit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { slug: string; treatmentIds: string[]; totalCents: number }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const profile = await clinicBySlug(data.slug);
    if (!profile) return { applicableCents: 0, balanceCents: 0, mode: null as string | null };
    const profileId = (profile as { id: string }).id;
    { const { syncMembershipCredits } = await import("./membership-credit-sync.server");
      await syncMembershipCredits({ profileId, patientUserId: userId }); }

    const { data: ledger } = await supabase
      .from("patient_credit_ledger")
      .select("delta_pennies")
      .eq("clinic_profile_id", profileId)
      .eq("patient_user_id", userId);
    const balance = (ledger ?? []).reduce(
      (s: number, r: { delta_pennies: number }) => s + Number(r.delta_pennies),
      0,
    );
    if (balance <= 0) return { applicableCents: 0, balanceCents: 0, mode: null as string | null };

    // Most permissive active plan wins: any > restricted (if matching) > manual.
    const { data: memberships } = await supabase
      .from("patient_memberships")
      .select("membership_plans(spend_mode, eligible_treatment_ids)")
      .eq("profile_id", profileId)
      .eq("patient_user_id", userId)
      .eq("status", "active");

    let mode: "any" | "restricted" | "manual" | null = null;
    let eligible: string[] = [];
    for (const m of memberships ?? []) {
      const plan = (m as { membership_plans?: { spend_mode: string; eligible_treatment_ids: string[] | null } | null })
        .membership_plans;
      if (!plan) continue;
      if (plan.spend_mode === "any") {
        mode = "any";
        break;
      }
      if (plan.spend_mode === "restricted") {
        const ids = plan.eligible_treatment_ids ?? [];
        if (data.treatmentIds.some((t) => ids.includes(t))) {
          mode = "restricted";
          eligible = ids;
        }
      } else if (!mode) {
        mode = "manual"; // manual pots are applied in-clinic, not online
      }
    }
    if (mode === "manual") {
      return { applicableCents: 0, balanceCents: balance, mode };
    }
    // No membership plan rules — plain clinic credit can be spent on anything.
    if (!mode) mode = "any";
    const applicableCents = Math.min(balance, Math.max(0, Math.round(data.totalCents)));
    return { applicableCents, balanceCents: balance, mode };

  });

// Deduct credit after a booking is confirmed. Idempotent on appointment id.
export const redeemMembershipCredit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { slug: string; appointmentId: string; amountCents: number }) => input,
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    
    const amount = Math.round(data.amountCents);
    if (amount <= 0) return { ok: true, applied: 0 };

    const profile = await clinicBySlug(data.slug);
    if (!profile) throw new Error("Clinic not found");
    const profileId = (profile as { id: string }).id;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Idempotency: already redeemed for this appointment?
    const { data: existing } = await supabaseAdmin
      .from("patient_credit_ledger")
      .select("id")
      .eq("ref_type", "appointment")
      .eq("ref_id", data.appointmentId)
      .eq("reason", "membership_spend")
      .limit(1);
    if ((existing ?? []).length) return { ok: true, applied: 0 };

    // Re-check balance server-side before deducting.
    const { data: ledgerRows } = await supabaseAdmin
      .from("patient_credit_ledger")
      .select("delta_pennies")
      .eq("clinic_profile_id", profileId)
      .eq("patient_user_id", userId);
    const balance = (ledgerRows ?? []).reduce(
      (s: number, r: { delta_pennies: number }) => s + Number(r.delta_pennies),
      0,
    );
    const applied = Math.min(amount, Math.max(0, balance));
    if (applied <= 0) return { ok: true, applied: 0 };

    const { error } = await supabaseAdmin.from("patient_credit_ledger").insert({
      patient_user_id: userId,
      clinic_profile_id: profileId,
      delta_pennies: -applied,
      reason: "membership_spend",
      ref_type: "appointment",
      ref_id: data.appointmentId,
      note: "Membership credit used on booking",
    } as never);
    if (error) throw error;
    return { ok: true, applied };
  });

// ============= Practitioner: invite patients to a plan =============

/** Clinic patients (with an email address) a plan can be offered to. */
export const listMembershipInviteCandidates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile || !membershipsEnabled(profile.slug)) return [];
    const { data, error } = await context.supabase
      .from("clinic_clients")
      .select("id, full_name, email, archived, is_blocked")
      .eq("profile_id", profile.id)
      .eq("archived", false)
      .eq("is_blocked", false)
      .not("email", "is", null)
      .order("full_name", { ascending: true })
      .limit(2000);
    if (error) throw error;
    const seen = new Set<string>();
    const out: Array<{ id: string; name: string; email: string }> = [];
    for (const c of (data ?? []) as any[]) {
      const email = String(c.email ?? "").trim().toLowerCase();
      if (!email || !email.includes("@") || seen.has(email)) continue;
      seen.add(email);
      out.push({ id: c.id as string, name: (c.full_name as string) || email, email });
    }
    return out;
  });

const inviteSchema = z.object({
  planId: z.string().uuid(),
  clientIds: z.array(z.string().uuid()).default([]),
  extraEmails: z.array(z.string().email()).default([]),
  message: z.string().max(500).nullish(),
});

/** Allocate a membership to patients — emails each of them a sign-up link. */
export const inviteToMembershipPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) throw new Error("Profile not found");
    if (!membershipsEnabled(profile.slug)) throw new Error(NOT_LIVE);

    const { data: planRow } = await context.supabase
      .from("membership_plans")
      .select("*")
      .eq("id", data.planId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    const plan = planRow as {
      id: string; name: string; price_cents: number; interval: "month" | "year";
      credit_cents: number; discount_percent: number | null; perks: string | null;
      included_treatments: Array<{ treatment_id: string; quantity: number }> | null;
      active: boolean;
    } | null;
    if (!plan) throw new Error("Plan not found");
    if (!plan.active) throw new Error("Make this plan visible before inviting patients to it.");

    // Resolve recipients
    const recipients = new Map<string, string>(); // email -> name
    if (data.clientIds.length) {
      const { data: clients } = await context.supabase
        .from("clinic_clients")
        .select("id, full_name, email")
        .eq("profile_id", profile.id)
        .in("id", data.clientIds);
      for (const c of (clients ?? []) as any[]) {
        const email = String(c.email ?? "").trim().toLowerCase();
        if (email.includes("@")) recipients.set(email, (c.full_name as string) || "there");
      }
    }
    for (const e of data.extraEmails) {
      const email = e.trim().toLowerCase();
      if (email && !recipients.has(email)) recipients.set(email, "there");
    }
    if (recipients.size === 0) throw new Error("Pick at least one patient or add an email address.");

    // Treatment names for the email
    const included = (plan.included_treatments ?? []) as Array<{ treatment_id: string; quantity: number }>;
    let includedTreatments: Array<{ name: string; quantity: number }> = [];
    if (included.length) {
      const { data: treatments } = await context.supabase
        .from("treatments")
        .select("id, name")
        .in("id", included.map((t) => t.treatment_id));
      const byId = new Map((treatments ?? []).map((t: any) => [t.id as string, t.name as string]));
      includedTreatments = included
        .map((t) => ({ name: byId.get(t.treatment_id) ?? "Treatment", quantity: t.quantity }))
        .filter((t) => !!t.name);
    }

    const { getPractitionerBranding, tryEnqueueAppEmail } = await import("./email/send.server");
    const branding = await getPractitionerBranding(profile.id);
    const clinicName = profile.clinic_name || branding.clinicName || profile.full_name || "Your clinic";
    const gbp = (c: number) => `£${(c / 100).toFixed(2)}`;
    const joinUrl = `https://modobook.uk/m/${profile.slug ?? ""}/memberships?plan=${plan.id}`;
    const perks = (plan.perks ?? "")
      .split("\n")
      .map((p) => p.trim())
      .filter(Boolean);

    let sent = 0;
    const failed: string[] = [];
    for (const [email, name] of recipients) {
      const res = await tryEnqueueAppEmail({
        templateName: "membership-invite",
        recipientEmail: email,
        messageId: `membership-invite-${plan.id}-${email}-${Date.now()}`,
        templateData: {
          profileId: profile.id,
          recipientName: name,
          clinicName,
          planName: plan.name,
          priceText: gbp(plan.price_cents),
          intervalLabel: plan.interval === "year" ? "year" : "month",
          creditText: plan.credit_cents > 0 ? gbp(plan.credit_cents) : null,
          discountPercent: plan.discount_percent,
          scheduleText: (await import("./membership-schedule")).membershipScheduleText(
            (plan as { treatment_frequency_months?: number }).treatment_frequency_months,
            (plan as { min_commitment_months?: number }).min_commitment_months,
          ),
          perks,
          includedTreatments,
          personalMessage: data.message || null,
          joinUrl,
          logoUrl: branding.logoUrl,
          brandColor: branding.brandColor,
        },
      });
      if (res.ok) sent += 1;
      else failed.push(email);
    }
    return { sent, failed };
  });

// Terms & conditions a patient has agreed to, for the practitioner's patient
// record. Looked up by clinic client id (and the linked patient account).
export const listPatientTermsAcceptances = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { clientId: string }) => input)
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile) return [];
    const { data: client } = await context.supabase
      .from("clinic_clients")
      .select("id, email")
      .eq("id", data.clientId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (!client) return [];
    const email = ((client as { email: string | null }).email ?? "").trim().toLowerCase();
    const { data: rows } = await context.supabase
      .from("membership_terms_acceptances")
      .select("id, plan_name, terms_text, checkbox_items, accepted_at, patient_email, client_id")
      .eq("clinic_profile_id", profile.id)
      .order("accepted_at", { ascending: false });
    return ((rows ?? []) as any[]).filter(
      (r) => r.client_id === data.clientId || (email && String(r.patient_email ?? "").toLowerCase() === email),
    );
  });

// ============= Practitioner: member payment history =============

export const listMembershipPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ membershipId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile || !membershipsEnabled(profile.slug)) return { payments: [], error: null as string | null };
    const { data: m } = await context.supabase
      .from("patient_memberships")
      .select("id, stripe_subscription_id")
      .eq("id", data.membershipId)
      .eq("profile_id", profile.id)
      .maybeSingle();
    const membership = m as { id: string; stripe_subscription_id: string | null } | null;
    if (!membership) throw new Error("Membership not found");
    if (!membership.stripe_subscription_id || !profile.stripe_connect_account_id) {
      return { payments: [], error: null as string | null };
    }
    try {
      const { getStripe } = await import("./stripe.server");
      const stripe = getStripe();
      const res = await stripe.invoices.list(
        { subscription: membership.stripe_subscription_id, limit: 100 },
        { stripeAccount: profile.stripe_connect_account_id },
      );
      const payments = res.data
        .filter((inv) => inv.status !== "draft")
        .map((inv) => {
          const failed =
            inv.status === "uncollectible" ||
            (inv.status === "open" && (inv.attempt_count ?? 0) > 0);
          const outcome: "successful" | "failed" | "pending" | "void" =
            inv.status === "paid" ? "successful" : inv.status === "void" ? "void" : failed ? "failed" : "pending";
          const paidAt = (inv as any).status_transitions?.paid_at as number | null | undefined;
          return {
            id: inv.id ?? "",
            date: new Date(((outcome === "successful" && paidAt) || inv.created) * 1000).toISOString(),
            amountCents: outcome === "successful" ? inv.amount_paid : inv.amount_due,
            outcome,
            receiptUrl: inv.hosted_invoice_url ?? null,
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date));
      return { payments, error: null as string | null };
    } catch (e) {
      console.error("[membership payments] list failed", data.membershipId, e);
      return { payments: [], error: "Couldn't load payments right now." };
    }
  });

// ============= Practitioner: member credit balance & deductions =============

export const listMemberCreditLedger = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ patientUserId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const profile = await getProfile(context.supabase, context.userId);
    if (!profile || !membershipsEnabled(profile.slug)) return { balanceCents: 0, entries: [] };
    const { data: link } = await context.supabase
      .from("patient_memberships")
      .select("id")
      .eq("profile_id", profile.id)
      .eq("patient_user_id", data.patientUserId)
      .limit(1);
    if (!(link ?? []).length) throw new Error("Membership not found");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin
      .from("patient_credit_ledger")
      .select("id, delta_pennies, reason, note, created_at")
      .eq("clinic_profile_id", profile.id)
      .eq("patient_user_id", data.patientUserId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    const entries = ((rows ?? []) as Array<{ id: string; delta_pennies: number; reason: string | null; note: string | null; created_at: string }>);
    const balanceCents = entries.reduce((s, r) => s + Number(r.delta_pennies ?? 0), 0);
    return { balanceCents, entries };
  });
