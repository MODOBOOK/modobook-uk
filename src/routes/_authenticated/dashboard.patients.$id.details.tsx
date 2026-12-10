import { createFileRoute } from "@tanstack/react-router";
import { PatientRecordSections } from "@/components/patient/PatientRecordSections";
import { PatientInvoices } from "@/components/patient/PatientInvoices";
export const Route = createFileRoute("/_authenticated/dashboard/patients/$id/details")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Patient overview | MODO" },
    { name: "description", content: "Manage this patient's overview records in MODO." },
    { property: "og:title", content: "Patient overview | MODO" },
    { property: "og:description", content: "Manage this patient's overview records in MODO." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PatientTab,
});

function PatientTab() {
  const { id } = Route.useParams();
  return <PatientRecordSections id={id} section="overview"><details className="rounded-xl border bg-card p-4"><summary className="cursor-pointer text-sm font-semibold">Invoices</summary><div className="mt-4"><PatientInvoices id={id} /></div></details></PatientRecordSections>;
}
