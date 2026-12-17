import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Loader2, Mail, Search, X, Check } from "lucide-react";
import { toast } from "sonner";
import { listAftercareTemplates } from "@/lib/aftercare-templates.functions";
import { emailConsultationAftercare } from "@/lib/consultations.functions";
import { aftercareEmailRecord, attachedAftercareForms, toggleAftercareForm } from "@/lib/consultation-aftercare";
import { useDemoGuard } from "@/hooks/use-demo-mode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Template = { id: string; name: string; body_html: string | null; is_system?: boolean | null; category?: string | null };

/** Attach the clinic's aftercare forms to a consultation and email them to the patient. */
export function AftercareFormsPanel({ consultationId, patientEmail, log, onChange }: {
  consultationId: string;
  patientEmail?: string | null;
  log: any;
  onChange: (log: any) => void;
}) {
  const list = useServerFn(listAftercareTemplates);
  const send = useServerFn(emailConsultationAftercare);
  const demo = useDemoGuard();
  const [picking, setPicking] = useState(false);
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);
  // Typing can continue while the email sends, so the result is written onto
  // the newest copy of the log rather than the one from when Send was pressed.
  const logRef = useRef(log);
  logRef.current = log;

  const templates = useQuery({
    queryKey: ["aftercare-templates"],
    queryFn: () => list() as Promise<Template[]>,
    enabled: picking,
  });

  const forms = attachedAftercareForms(log);
  const emailed = aftercareEmailRecord(log);
  const advice = typeof log?.aftercare === "string" ? log.aftercare.trim() : "";
  const to = (patientEmail ?? "").trim();
  const hasContent = advice.length > 0 || forms.length > 0;

  const query = search.trim().toLowerCase();
  const options = (templates.data ?? []).filter(
    (t) => !query || t.name.toLowerCase().includes(query) || (t.category ?? "").toLowerCase().includes(query),
  );

  const emailing = useMutation({
    mutationFn: () =>
      send({ data: { id: consultationId, advice, forms: forms.map((f) => ({ name: f.name, body: f.body })) } }),
    onSuccess: (res) => {
      if (!res.sent) { toast.error(res.reason); return; }
      onChange({ ...logRef.current, aftercare_email: { sent_at: res.sent_at, to: res.to, forms: forms.map((f) => f.name) } });
      toast.success(`Aftercare emailed to ${res.to}`);
    },
    onError: () => toast.error("The email could not be sent. Please try again."),
  });

  return (
    <div className="space-y-3">
      <div className="space-y-3 rounded-xl border bg-card p-3" data-testid="aftercare-forms">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <Label className="text-sm">Aftercare forms</Label>
            <p className="text-xs text-muted-foreground">Attach the aftercare forms you gave this patient.</p>
          </div>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => setPicking((v) => !v)}>
            {picking ? "Done" : "Attach form"}
          </Button>
        </div>

        {forms.length > 0 && (
          <ul className="space-y-2">
            {forms.map((f) => {
              const open = viewing === f.id;
              return (
                <li key={f.id} className="rounded-lg border bg-muted/20">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 p-1">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setViewing(open ? null : f.id)}
                      className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm font-medium outline-hidden hover:bg-muted/50 focus-visible:bg-muted/50 sm:min-h-9"
                    >
                      <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                      <span className="truncate">{f.name}</span>
                    </button>
                    <Button type="button" size="icon" variant="ghost" className="h-11 w-11 shrink-0 sm:h-9 sm:w-9" aria-label={`Remove ${f.name}`} onClick={() => onChange({ ...log, aftercare_forms: forms.filter((x) => x.id !== f.id) })}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  {open && (
                    <p className="max-h-72 overflow-y-auto whitespace-pre-wrap border-t px-3 py-2 text-sm text-muted-foreground">
                      {f.body || "This form has no wording."}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {picking && (
          <div className="space-y-2 border-t pt-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search aftercare forms" aria-label="Search aftercare forms" className="pl-9" />
            </div>
            {templates.isLoading ? (
              <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
            ) : templates.isError ? (
              <p className="py-2 text-sm text-destructive">Your aftercare forms could not be loaded.</p>
            ) : options.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">No aftercare forms found.</p>
            ) : (
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {options.map((t) => {
                  const on = forms.some((f) => f.id === t.id);
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onChange({ ...log, aftercare_forms: toggleAftercareForm(forms, t) })}
                        className={`grid min-h-11 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-3 py-2 text-left text-sm outline-hidden hover:bg-muted/50 focus-visible:bg-muted/50 ${on ? "border-primary bg-primary/5" : ""}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{t.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {[t.category, t.is_system ? "MODO form" : "Your form"].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        {on && <Check className="h-4 w-4 shrink-0 text-primary" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <p className="min-w-0 text-xs text-muted-foreground" data-testid="aftercare-email-status">
          {emailed
            ? `Emailed to ${emailed.to} on ${new Date(emailed.sent_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`
            : to
              ? `Sends your advice and attached forms to ${to}`
              : "Add the patient's email address to send aftercare."}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11 sm:h-9"
          disabled={!to || !hasContent || emailing.isPending}
          onClick={() => {
            if (demo.blocked("Emails are not sent from the demo account.")) return;
            emailing.mutate();
          }}
        >
          {emailing.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
          {emailed ? "Email again" : "Email aftercare to patient"}
        </Button>
      </div>
    </div>
  );
}
