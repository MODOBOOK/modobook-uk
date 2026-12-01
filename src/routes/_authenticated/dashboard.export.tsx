import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { ClinicDataExportCard } from "@/components/ClinicDataExportCard";

export const Route = createFileRoute("/_authenticated/dashboard/export")({
  ssr: false,
  component: ExportPage,
});

function ExportPage() {
  const { profile } = Route.useRouteContext() as { profile: { __is_owner?: boolean } };
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/dashboard/menu" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Menu
      </Link>
      {profile.__is_owner !== false ? (
        <ClinicDataExportCard />
      ) : (
        <p className="text-sm text-muted-foreground">Only the clinic owner can export clinic data.</p>
      )}
    </div>
  );
}
