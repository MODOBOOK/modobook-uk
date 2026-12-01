import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PAGE = 1000;

async function allRows(supabase: any, table: string, columns: string, profileId: string, order = "created_at") {
  const rows: any[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq("profile_id", profileId)
      .order(order)
      .order("id")
      .range(offset, offset + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

/** Storage path inside clinic-assets for a stored (possibly expired) signed URL. */
function storagePath(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/\/storage\/v1\/object\/(?:sign|public)\/clinic-assets\/([^?]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/**
 * Full data export for the signed-in clinic owner. Every query is scoped to the
 * caller's own clinic profile id, and photo links are re-signed only for files
 * under that clinic's own storage folder.
 */
export const getClinicExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { resolveClinicAccess } = await import("./clinic-context.server");
    const access = await resolveClinicAccess(supabase, userId);
    if (!access.profileId || !access.isOwner) throw new Error("Only the clinic owner can export clinic data.");
    const pid = access.profileId;

    const [clients, appointments, treatments, notes, files, consents, forms, medications, prescriptions, practitioners, locations] =
      await Promise.all([
        allRows(supabase, "clinic_clients", "id,full_name,email,phone,dob,gender,address_line1,address_line2,city,county,postcode,country,group_name,notes,has_allergies,allergies,gp_name,gp_address,emergency_contact_name,emergency_contact_phone,marketing_opt_in,archived,medical_form_data,created_at", pid),
        allRows(supabase, "appointments", "id,scheduled_date,start_time,end_time,patient_name,patient_email,patient_phone,treatment_id,treatment_name_snapshot,practitioner_id,location_id,status,payment_status,payment_method,total_amount,deposit_paid_at,amount_paid_cents,amount_refunded_cents,notes,practitioner_notes,created_at", pid, "scheduled_date"),
        allRows(supabase, "treatments", "id,name,description,duration,price,active,is_consultation,created_at", pid),
        allRows(supabase, "client_notes", "id,client_id,body,face_map,visible_to_patient,created_at,updated_at", pid),
        allRows(supabase, "client_files", "id,client_id,kind,url,filename,created_at", pid),
        allRows(supabase, "appointment_consents", "id,client_id,appointment_id,consent_template_id,status,signature_name,signed_at,created_at", pid),
        allRows(supabase, "appointment_medical_forms", "id,client_id,appointment_id,template_id,status,response,submitted_at,created_at", pid),
        allRows(supabase, "client_medications", "id,client_id,drug,dose,route,frequency,prescriber,started_on,stopped_on,is_current,notes,created_at", pid),
        allRows(supabase, "client_prescriptions", "id,client_id,product,dose,strength,form,quantity,route,directions,prescriber_name,prescribed_on,notes,created_at", pid),
        allRows(supabase, "practitioners", "id,name,created_at", pid).catch(() => []),
        allRows(supabase, "locations", "id,name,created_at", pid).catch(() => []),
      ]);

    // Template wording so forms read as questions and consent text, not raw ids.
    const consentIds = Array.from(new Set(consents.map((c) => c.consent_template_id).filter(Boolean)));
    const formIds = Array.from(new Set(forms.map((f) => f.template_id).filter(Boolean)));
    const [consentTemplates, formTemplates] = await Promise.all([
      consentIds.length
        ? supabase.from("consent_templates").select("id,name,summary,body_markdown,sections").in("id", consentIds).then((r: any) => r.data ?? [])
        : Promise.resolve([]),
      formIds.length
        ? supabase.from("medical_form_templates").select("id,name,schema").in("id", formIds).then((r: any) => r.data ?? [])
        : Promise.resolve([]),
    ]);

    // Re-sign photo/document links (stored links may have expired); only this clinic's folder.
    const paths = files.map((f) => storagePath(f.url)).map((p) => (p && p.startsWith(`${pid}/`) ? p : null));
    const signed = new Map<string, string>();
    const want = Array.from(new Set(paths.filter((p): p is string => !!p)));
    for (let i = 0; i < want.length; i += 200) {
      const { data } = await supabase.storage.from("clinic-assets").createSignedUrls(want.slice(i, i + 200), 3600);
      for (const r of data ?? []) if (r.path && r.signedUrl) signed.set(r.path, r.signedUrl);
    }
    const fileRows = files.map((f, i) => ({
      id: f.id as string,
      client_id: f.client_id as string,
      kind: f.kind as string,
      filename: (f.filename as string | null) ?? null,
      created_at: f.created_at as string,
      download_url: paths[i] ? signed.get(paths[i]!) ?? null : null,
    }));

    return JSON.parse(JSON.stringify({
      clients, appointments, treatments, notes, files: fileRows, consents, forms, medications, prescriptions, practitioners, locations,
      consentTemplates, formTemplates,
    })) as Record<string, any[]>;
  });
