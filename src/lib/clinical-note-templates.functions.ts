import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clinicalNoteTemplateSchema } from "./clinical-note-template-schema";

export const getClinicalNoteTemplateSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ profileId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { activeProfileId } = await import("./clinic-context.server");
    if (await activeProfileId(context.supabase, context.userId) !== data.profileId) throw new Error("Please reopen this clinic's notes.");
    const result = await context.supabase.from("profiles").select("show_system_note_templates").eq("id", data.profileId).single();
    if (result.error) throw result.error;
    return { showSystemTemplates: result.data.show_system_note_templates };
  });

export const saveClinicalNoteTemplateSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ showSystemTemplates: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { assertClinicOwner } = await import("./clinic-context.server");
    const profileId = await assertClinicOwner(context.supabase, context.userId);
    const result = await context.supabase.from("profiles").update({ show_system_note_templates: data.showSystemTemplates }).eq("id", profileId).select("show_system_note_templates").single();
    if (result.error) throw result.error;
    return { showSystemTemplates: result.data.show_system_note_templates };
  });

export const listClinicalNoteTemplates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ profileId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { activeProfileId } = await import("./clinic-context.server");
    if (await activeProfileId(context.supabase, context.userId) !== data.profileId) throw new Error("Please reopen this clinic's notes.");
    const rows = [];
    for (let offset = 0; ; offset += 1000) {
      const result = await context.supabase.from("clinical_note_templates")
        .select("id,title,category,body").eq("profile_id", data.profileId)
        .order("title").order("id").range(offset, offset + 999);
      if (result.error) throw result.error;
      rows.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 1000) break;
    }
    return rows;
  });

export const saveClinicalNoteTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => clinicalNoteTemplateSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertClinicOwner } = await import("./clinic-context.server");
    const profileId = await assertClinicOwner(context.supabase, context.userId);
    const values = { title: data.title, category: data.category, body: data.body, updated_at: new Date().toISOString() };
    const result = data.id
      ? await context.supabase.from("clinical_note_templates").update(values).eq("id", data.id).eq("profile_id", profileId).select("id").single()
      : await context.supabase.from("clinical_note_templates").insert({ ...values, profile_id: profileId }).select("id").single();
    if (result.error) throw result.error;
    return result.data;
  });

export const deleteClinicalNoteTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { assertClinicOwner } = await import("./clinic-context.server");
    const profileId = await assertClinicOwner(context.supabase, context.userId);
    const { error } = await context.supabase.from("clinical_note_templates").delete().eq("id", data.id).eq("profile_id", profileId).select("id").single();
    if (error) throw error;
    return { ok: true };
  });
