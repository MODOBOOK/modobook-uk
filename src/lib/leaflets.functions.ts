import { createServerFn } from "@tanstack/react-start";

export const LEAFLET_BUCKET = "treatment-leaflets";

/**
 * Public: turn a stored leaflet path ("storage:<path>") into a temporary signed URL
 * so patients on the booking page can open the PDF without the bucket being public.
 */
export const getLeafletSignedUrl = createServerFn({ method: "POST" })
  .inputValidator((input: { path: string }) => input)
  .handler(async ({ data }) => {
    const path = String(data.path || "").replace(/^storage:/, "");
    if (!path || path.includes("..")) return { url: null as string | null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Only sign files that a clinic has attached as a public leaflet or course handout.
    const ref = `storage:${path}`;
    const [{ data: t }, { data: c }] = await Promise.all([
      (supabaseAdmin as any).from("treatments").select("id").eq("leaflet_url", ref).limit(1),
      (supabaseAdmin as any).from("training_courses").select("id").eq("handout_url", ref).limit(1),
    ]);
    if (!(t?.length || c?.length)) return { url: null as string | null };
    const { data: signed, error } = await supabaseAdmin.storage
      .from(LEAFLET_BUCKET)
      .createSignedUrl(path, 60 * 60);
    if (error) return { url: null as string | null };
    return { url: signed?.signedUrl ?? null };
  });
