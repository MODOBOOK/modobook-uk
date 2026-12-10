import { createFileRoute } from "@tanstack/react-router";
import { PatientRecordSections } from "@/components/patient/PatientRecordSections";
import { PatientTimeline } from "@/components/patient/PatientTimeline";
export const Route = createFileRoute("/_authenticated/dashboard/patients/$id/timeline")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Patient appointments and history | MODO" },
    { name: "description", content: "Manage this patient's history records in MODO." },
    { property: "og:title", content: "Patient appointments and history | MODO" },
    { property: "og:description", content: "Manage this patient's history records in MODO." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PatientTab,
});

function PatientTab() {
  const { id } = Route.useParams();
  return <PatientRecordSections id={id} section="history"><section aria-label="Activity timeline" className="space-y-3"><h3 className="text-base font-semibold">Activity timeline</h3><PatientTimeline id={id} /></section></PatientRecordSections>;
}
