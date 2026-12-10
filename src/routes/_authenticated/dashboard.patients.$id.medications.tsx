import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/patients/$id/medications")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/dashboard/patients/$id/photos", params: { id: params.id }, statusCode: 301 });
  },
});
