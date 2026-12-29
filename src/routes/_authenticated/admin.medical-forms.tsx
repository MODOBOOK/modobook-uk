import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { amIAdmin } from "@/lib/admin.functions";
import { deleteSystemForm, listSystemForms } from "@/lib/medical-forms.functions";
import { canDeleteSystemForm } from "@/lib/system-medical-forms";
import { AdminShell } from "@/components/admin/AdminShell";
import { FormEditor } from "@/components/medical-forms/FormEditor";
import { AiGenerateFormDialog } from "@/components/medical-forms/AiGenerateFormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Pencil, Plus, Shield, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/medical-forms")({
  ssr: false,
  loader: async () => {
    const me = await amIAdmin();
    if (!me.admin) throw new Error("You do not have admin access.");
    return null;
  },
  head: () => ({ meta: [{ title: "System medical forms · Modo Admin" }, { name: "robots", content: "noindex" }] }),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-md p-6 text-center">
      <Shield className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
      <h1 className="text-lg font-semibold">Admin only</h1>
      <p className="mt-1 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
    </div>
  ),
  component: Page,
});

const VALIDITY: Record<string, string> = {
  always_required: "Always required",
  once_per_year: "Once per year",
  once_per_6_months: "Once per 6 months",
  once_per_3_months: "Once per 3 months",
  once: "Once only",
};

function Page() {
  const list = useServerFn(listSystemForms);
  const remove = useServerFn(deleteSystemForm);
  const qc = useQueryClient();
  // null = list, "" = new form, otherwise the form being edited.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "system-medical-forms"],
    queryFn: () => list(),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "system-medical-forms"] });

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}" for every clinic? This can't be undone.`)) return;
    try {
      await remove({ data: { id } });
      toast.success("System form deleted");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete the form");
    }
  }

  if (editingId !== null) {
    return (
      <AdminShell>
        <FormEditor
          mode="system"
          formId={editingId}
          cats={[]}
          onClose={() => { setEditingId(null); refresh(); }}
        />
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl">System medical forms</h1>
          <p className="text-sm text-muted-foreground">
            Shared forms every clinic can attach to its treatments. Edits apply to all clinics straight away.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAiOpen(true)}>
            <Sparkles className="mr-2 h-4 w-4" />Generate with AI
          </Button>
          <Button onClick={() => setEditingId("")}><Plus className="mr-2 h-4 w-4" />Add system form</Button>
        </div>
      </div>
      <AiGenerateFormDialog
        mode="system"
        open={aiOpen}
        onOpenChange={setAiOpen}
        onCreated={(id, openEditor) => { refresh(); if (openEditor && id) setEditingId(id); }}
      />
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          ) : error ? (
            <p className="p-4 text-sm text-destructive">Could not load the system forms.</p>
          ) : !data?.length ? (
            <p className="p-4 text-sm text-muted-foreground">No system forms yet.</p>
          ) : (
            <ul className="divide-y">
              {data.map((f) => {
                const deletable = canDeleteSystemForm(f.usage);
                return (
                  <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{f.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {VALIDITY[f.validity] ?? f.validity} · Attached to {f.usage.treatments.toLocaleString()} treatment
                        {f.usage.treatments === 1 ? "" : "s"} · Sent to patients {f.usage.submissions.toLocaleString()} time
                        {f.usage.submissions === 1 ? "" : "s"} · Updated {new Date(f.updated_at).toLocaleDateString("en-GB")}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button size="sm" variant="outline" onClick={() => setEditingId(f.id)}>
                        <Pencil className="mr-1.5 h-3.5 w-3.5" />Review / edit
                      </Button>
                      <Button
                        size="icon" variant="ghost" className="h-8 w-8 text-destructive"
                        aria-label={`Delete ${f.name}`}
                        title={deletable ? "Delete" : "In use by clinics or patients — can't be deleted"}
                        disabled={!deletable}
                        onClick={() => handleDelete(f.id, f.name)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </AdminShell>
  );
}
