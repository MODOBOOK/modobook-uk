import { consultationNoteParts, consultationDiagram } from "./consultation-notes";
import { pgq } from "./pgrst-quote";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { pickBookedVisit } from "./consultation-booked";
import { aftercareEmailBody } from "./consultation-aftercare";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function __activeProfileId(supabase: any, userId: string) {
  const { activeProfileId } = await import("./clinic-context.server");
  return (await activeProfileId(supabase, userId)) ?? "00000000-0000-0000-0000-000000000000";
}

async function getProfileId(supabase: any, userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", await __activeProfileId(supabase, userId))
    .maybeSingle();
  return data?.id as string | undefined;
}

export const listConsultations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) return [];
    const { data, error } = await supabase
      .from("consultations")
      .select("id, patient_name, patient_email, patient_phone, status, current_step, created_at, updated_at, completed_at")
      .eq("profile_id", pid)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

export const listConsultationsForPatient = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { email?: string; name?: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) return [];
    let q = supabase
      .from("consultations")
      .select("id, patient_name, patient_email, status, current_step, created_at, updated_at, completed_at")
      .eq("profile_id", pid)
      .order("updated_at", { ascending: false });
    if (data.email) q = q.ilike("patient_email", data.email);
    else if (data.name) q = q.ilike("patient_name", data.name);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const getConsultation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const { data: row, error } = await supabase
      .from("consultations")
      .select("*")
      .eq("id", data.id)
      .eq("profile_id", pid)
      .maybeSingle();
    if (error) throw error;
    if (!row) throw new Error("Not found");
    return row;
  });

export const createConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { patient_name: string; patient_email?: string; patient_phone?: string; appointment_id?: string | null; patient_id?: string | null }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const { data: row, error } = await supabase
      .from("consultations")
      .insert({
        profile_id: pid,
        patient_name: data.patient_name,
        patient_email: data.patient_email ?? null,
        patient_phone: data.patient_phone ?? null,
        appointment_id: data.appointment_id ?? null,
        patient_id: data.patient_id ?? null,
      })
      .select("id")
      .single();
    if (error) throw error;
    return row;
  });


export const updateConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; patch: Record<string, any> }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const allowed = [
      "patient_name","patient_email","patient_phone","status","current_step",
      "medical","concerns","assessment","before_photos","treatment_plan",
      "consent","after_photos","treatment_log","invoice","notes","completed_at",
    ];
    const patch: Record<string, any> = {};
    for (const k of allowed) if (k in data.patch) patch[k] = data.patch[k];
    const { error } = await supabase
      .from("consultations")
      .update(patch as any)
      .eq("id", data.id)
      .eq("profile_id", pid);
    if (error) throw error;
    // Whenever a signed consent is saved, mirror it onto the patient profile.
    if (patch['consent'] && (patch['consent'] as any).signature) {
      try {
        const { syncConsultationConsent } = await import("@/lib/consultation-consent.server");
        await syncConsultationConsent(supabase, pid, data.id);
      } catch (e) { console.error("[updateConsultation] consent sync failed", e); }
    }
    // Medical history mirrors onto the patient profile as it is filled in.
    if (patch['medical']) {
      try {
        const { syncConsultationMedical } = await import("@/lib/consultation-medical.server");
        await syncConsultationMedical(supabase, pid, data.id);
      } catch (e) { console.error("[updateConsultation] medical sync failed", e); }
    }
    return { ok: true };
  });


// Mirrors a signed consultation consent onto the patient's profile straight
// away, regardless of whether the consultation has been completed.
export const saveConsultationConsentToProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const { syncConsultationConsent } = await import("@/lib/consultation-consent.server");
    return await syncConsultationConsent(supabase, pid, data.id);
  });

// The treatments the patient is booked for, used to start the consultation's
// "Products used" list. Read-only and limited to the caller's own clinic.
export const getBookedTreatmentsForConsultation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) return null;
    const { data: cons } = await supabase
      .from("consultations")
      .select("patient_name, patient_email, created_at")
      .eq("id", data.id)
      .eq("profile_id", pid)
      .maybeSingle();
    if (!cons) return null;
    const escapeLike = (v: string) => v.replace(/[\\%_]/g, (ch) => `\\${ch}`);
    const email = (cons.patient_email ?? "").trim();
    const name = (cons.patient_name ?? "").trim();
    if (!email && !name) return null;
    let q = supabase
      .from("appointments")
      .select("id, scheduled_date, start_time, treatment_name_snapshot, treatment_price_snapshot, status, payment_hold_expires_at, total_amount, amount_paid_cents, amount_refunded_cents, payment_status")
      .eq("profile_id", pid)
      .not("status", "in", "(cancelled,no_show)")
      .order("scheduled_date", { ascending: false })
      .order("id", { ascending: true })
      .limit(300);
    q = email ? q.ilike("patient_email", escapeLike(email)) : q.ilike("patient_name", escapeLike(name));
    const { data: rows, error } = await q;
    if (error) throw error;
    const now = Date.now();
    // A booking whose unpaid checkout hold has run out never happened.
    const live = (rows ?? []).filter(
      (a) => !(a.status === "pending" && a.payment_hold_expires_at && new Date(a.payment_hold_expires_at).getTime() < now),
    );
    const londonDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(d);
    return pickBookedVisit(
      live.map((a) => ({
        id: a.id,
        scheduled_date: String(a.scheduled_date),
        start_time: a.start_time,
        treatment_name_snapshot: a.treatment_name_snapshot,
        treatment_price_snapshot: a.treatment_price_snapshot,
        total_amount: a.total_amount,
        amount_paid_cents: a.amount_paid_cents,
        amount_refunded_cents: a.amount_refunded_cents,
        payment_status: a.payment_status,
      })),
      londonDay(new Date(cons.created_at)),
      londonDay(new Date()),
    );
  });

// Emails the consultation's aftercare (written advice plus attached forms) to
// the patient. The recipient is always the email saved on the consultation,
// never an address chosen by the caller.
export const emailConsultationAftercare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        advice: z.string().max(10000),
        forms: z.array(z.object({ name: z.string().max(200), body: z.string().max(30000) })).max(10),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const { data: cons } = await supabase
      .from("consultations")
      .select("id, patient_name, patient_email")
      .eq("id", data.id)
      .eq("profile_id", pid)
      .maybeSingle();
    if (!cons) throw new Error("Consultation not found");
    const to = (cons.patient_email ?? "").trim();
    if (!to) return { sent: false as const, reason: "This patient has no email address saved." };
    const { enqueueAppEmail, getPractitionerBranding } = await import("@/lib/email/send.server");
    const branding = await getPractitionerBranding(pid);
    const body = aftercareEmailBody({
      patientName: cons.patient_name,
      clinicName: branding.clinicName,
      advice: data.advice,
      forms: data.forms,
    });
    if (!body) return { sent: false as const, reason: "Write some aftercare advice or attach a form first." };
    const sentAt = new Date().toISOString();
    const res = await enqueueAppEmail({
      templateName: "patient-message",
      recipientEmail: to,
      messageId: `consultation-aftercare-${cons.id}-${Date.now()}`,
      templateData: {
        profileId: pid,
        patientName: cons.patient_name,
        clinicName: branding.clinicName,
        subject: `Aftercare instructions from ${branding.clinicName}`,
        body,
        logoUrl: branding.logoUrl,
        brandColor: branding.brandColor,
      },
    });
    if (res.skipped || !res.ok) {
      const reasons: Record<string, string> = {
        "invalid-recipient": "The patient's saved email address doesn't look valid.",
        "clinic-email-paused": "Emails are paused for this clinic.",
        "demo-mode": "Emails are not sent from the demo account.",
        suppressed: "This patient's email address can't receive emails (it bounced or was blocked).",
        unsubscribed: "This patient has unsubscribed from emails.",
      };
      if (!res.skipped) console.error("[emailConsultationAftercare] send failed", res.error);
      return { sent: false as const, reason: reasons[res.skipped ?? ""] ?? "The email could not be sent. Please try again." };
    }
    return { sent: true as const, to, sent_at: sentAt };
  });

// Same, for the medical history captured in the consultation.
export const saveConsultationMedicalToProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const { syncConsultationMedical } = await import("@/lib/consultation-medical.server");
    return await syncConsultationMedical(supabase, pid, data.id);
  });




export const deleteConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");
    const { error } = await supabase.from("consultations").delete().eq("id", data.id).eq("profile_id", pid);
    if (error) throw error;
    return { ok: true };
  });

// Ensures the consultation is linked to a clinic_client so features that
// require a patient record (e.g. sending additional medical forms) work.
// Reuses an existing client (matched by email, then name) or creates a new one.
export const ensureConsultationPatient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) throw new Error("No profile");

    const { data: cons, error: cErr } = await supabase
      .from("consultations")
      .select("id, patient_id, patient_name, patient_email, patient_phone")
      .eq("id", data.id)
      .eq("profile_id", pid)
      .maybeSingle();
    if (cErr) throw cErr;
    if (!cons) throw new Error("Consultation not found");
    if (cons.patient_id) return { patient_id: cons.patient_id as string };

    let clientId: string | null = null;
    if (cons.patient_email) {
      const { data: existing } = await supabase
        .from("clinic_clients")
        .select("id")
        .eq("profile_id", pid)
        .ilike("email", cons.patient_email)
        .maybeSingle();
      if (existing?.id) clientId = existing.id as string;
    }
    if (!clientId && cons.patient_name) {
      const { data: existing } = await supabase
        .from("clinic_clients")
        .select("id")
        .eq("profile_id", pid)
        .ilike("full_name", cons.patient_name)
        .maybeSingle();
      if (existing?.id) clientId = existing.id as string;
    }
    if (!clientId) {
      const { data: created, error: iErr } = await supabase
        .from("clinic_clients")
        .insert({
          profile_id: pid,
          full_name: cons.patient_name || "Unnamed patient",
          email: cons.patient_email ?? null,
          phone: cons.patient_phone ?? null,
        })
        .select("id")
        .single();
      if (iErr) throw iErr;
      clientId = created.id as string;
    }

    const { error: uErr } = await supabase
      .from("consultations")
      .update({ patient_id: clientId })
      .eq("id", data.id)
      .eq("profile_id", pid);
    if (uErr) throw uErr;

    return { patient_id: clientId };
  });

// Read-only notes derived from a patient's consultations, so they can be
// surfaced inside the Notes section of the patient profile.
export const listConsultationNotesForClient = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { client_id: string }) => d)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const pid = await getProfileId(supabase, userId);
    if (!pid) return [];

    const { data: client } = await supabase
      .from("clinic_clients")
      .select("id, full_name, email")
      .eq("id", data.client_id)
      .eq("profile_id", pid)
      .maybeSingle();
    if (!client) return [];

    const filters = [`patient_id.eq.${client.id}`];
    if (client.email) filters.push(`patient_email.ilike.${pgq(client.email.replace(/[%_]/g, "\\$&"))}`);
    if (client.full_name) filters.push(`patient_name.ilike.${pgq(client.full_name.replace(/[%_]/g, "\\$&"))}`);

    const { data: rows, error } = await supabase
      .from("consultations")
      .select("id, created_at, updated_at, completed_at, status, medical, concerns, assessment, treatment_plan, treatment_log, notes")
      .eq("profile_id", pid)
      .or(filters.join(","))
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;

    const out: any[] = [];
    for (const c of (rows as any[]) ?? []) {
      const parts = consultationNoteParts(c);

      for (const p of parts) {
        out.push({
          id: `consult:${c.id}:${p.label}`,
          consultation_id: c.id,
          source: "consultation",
          heading: p.label,
          body: p.body,
          visible_to_patient: false,
          created_at: c.completed_at || c.updated_at || c.created_at,
        });
      }

      // The face map drawn in the Treatment stage, once the consultation is completed.
      const diagram = consultationDiagram(c);
      if (diagram) {
        out.push({
          id: `consult:${c.id}:${diagram.label}`,
          consultation_id: c.id,
          source: "consultation",
          heading: diagram.label,
          body: diagram.body,
          face_map: diagram.face_map,
          visible_to_patient: false,
          created_at: c.completed_at || c.updated_at || c.created_at,
        });
      }
    }
    return out;
  });
