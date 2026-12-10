import { createFileRoute } from "@tanstack/react-router";
import { getMyProfile } from "@/lib/profiles.functions";
import { listClinicalNoteTemplates, getClinicalNoteTemplateSettings } from "@/lib/clinical-note-templates.functions";
import { ClinicalNoteTemplatesPanel } from "@/components/settings/ClinicalNoteTemplatesPanel";

export const Route = createFileRoute("/_authenticated/dashboard/clinical-note-templates")({
  ssr: false,
  loader: async ({ context }) => {
    const profile = await getMyProfile();
    if (!profile) throw new Error("No profile");
    await Promise.all([context.queryClient.ensureQueryData({
      queryKey: ["clinical-note-templates", profile.id],
      queryFn: () => listClinicalNoteTemplates({ data: { profileId: profile.id } }),
    }), context.queryClient.ensureQueryData({
      queryKey: ["clinical-note-template-settings", profile.id],
      queryFn: () => getClinicalNoteTemplateSettings({ data: { profileId: profile.id } }),
    })]);
    return { profile };
  },
  head: () => ({ meta: [
    { title: "Clinical note templates | MODO" },
    { name: "description", content: "Manage reusable wording for patient notes and consultations." },
    { property: "og:title", content: "Clinical note templates | MODO" },
    { property: "og:description", content: "Manage reusable wording for patient notes and consultations." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: () => <p className="p-6">Could not load clinical note templates. Please reload to try again.</p>,
  notFoundComponent: () => <p className="p-6">Clinical note templates not found.</p>,
  component: ClinicalNoteTemplatesPage,
});

function ClinicalNoteTemplatesPage() {
  const { profile } = Route.useLoaderData();
  return <div className="space-y-6 p-4 sm:p-6">
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">Clinical note templates</h1>
      <p className="mt-1 text-sm text-muted-foreground">Services &amp; forms</p>
    </div>
    <ClinicalNoteTemplatesPanel profileId={profile.id} canManage={profile.__is_owner === true} />
  </div>;
}