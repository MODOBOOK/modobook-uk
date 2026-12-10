import { createFileRoute } from "@tanstack/react-router";
import { PatientRecordSections } from "@/components/patient/PatientRecordSections";
import { PatientPhotoTimeline } from "@/components/patient/PatientPhotoTimeline";
export const Route = createFileRoute("/_authenticated/dashboard/patients/$id/photos")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Patient photos and documents | MODO" },
    { name: "description", content: "Manage this patient's files records in MODO." },
    { property: "og:title", content: "Patient photos and documents | MODO" },
    { property: "og:description", content: "Manage this patient's files records in MODO." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PatientTab,
});

function PatientTab() {
  const { id } = Route.useParams();
  return <PatientRecordSections id={id} section="files"><PatientPhotoTimeline id={id} /></PatientRecordSections>;
}
