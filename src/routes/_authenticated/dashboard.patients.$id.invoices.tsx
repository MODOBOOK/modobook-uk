import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/patients/$id/invoices")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/dashboard/patients/$id/details", params: { id: params.id }, statusCode: 301 });
  },
});
