import { createFileRoute } from "@tanstack/react-router";
import { PatientRecordSections } from "@/components/patient/PatientRecordSections";

export const Route = createFileRoute("/_authenticated/dashboard/patients/$id/clinical")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Patient clinical record | MODO" },
    { name: "description", content: "Manage this patient's clinical records in MODO." },
    { property: "og:title", content: "Patient clinical record | MODO" },
    { property: "og:description", content: "Manage this patient's clinical records in MODO." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PatientTab,
});

function PatientTab() {
  const { id } = Route.useParams();
  return <PatientRecordSections id={id} section="clinical"></PatientRecordSections>;
}
