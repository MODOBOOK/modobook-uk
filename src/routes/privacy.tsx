import { createFileRoute, Link } from "@tanstack/react-router";
import { PrivacyPolicyContent } from "@/components/PrivacyPolicyContent";
import { BrandMark } from "@/components/BrandMark";

export const Route = createFileRoute("/privacy")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Privacy Policy | MODO" },
      {
        name: "description",
        content:
          "How MODO collects, uses and protects personal and health data under UK GDPR and the Data Protection Act 2018.",
      },
      { property: "og:title", content: "Privacy Policy | MODO" },
      {
        property: "og:description",
        content: "How MODO protects personal and health data under UK GDPR and the Data Protection Act 2018.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://modobook.uk/privacy" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://modobook.uk/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link to="/"><BrandMark size="sm" /></Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">← Home</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">
        <PrivacyPolicyContent />

      </main>
    </div>
  );
}
