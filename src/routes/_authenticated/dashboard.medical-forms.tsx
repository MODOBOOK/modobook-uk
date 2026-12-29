import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  listForms, saveForm, deleteForm, getForm, cloneForm,
  listFormCategories, upsertFormCategory, deleteFormCategory,
  listRecentFormSubmissions,
} from "@/lib/medical-forms.functions";
import { FormResponseDialog } from "@/components/patient/FormResponseDialog";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SafeHtml } from "@/components/SafeHtml";
import { SignaturePad } from "@/components/SignaturePad";
import { getMyTreatments } from "@/lib/treatments.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from "@/components/ui/accordion";
import {
  Search, Plus, Pencil, Trash2, ChevronUp, ChevronDown, Heading1, Type as TypeIcon,
  TextCursorInput, ListChecks, CheckSquare, Minus, MoveVertical, Signature, Loader2, X,
  Copy, GripVertical, Info, Star, CircleDot, ListTodo,
} from "lucide-react";
import { toast } from "sonner";
import { amIAdmin } from "@/lib/admin.functions";
import { ShieldCheck } from "lucide-react";
import { AiGenerateFormDialog } from "@/components/medical-forms/AiGenerateFormDialog";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/medical-forms")({
  ssr: false,
  component: FormsPage,
});

import { FormEditor, type FormSchema } from "@/components/medical-forms/FormEditor";

type Form = {
  id: string;
  name: string;
  description: string | null;
  schema: FormSchema | null;
  category_id: string | null;
  validity: string;
  is_system: boolean;
  profile_id: string | null;
};
type Cat = { id: string; name: string };

function FormsPage() {
  const fetchForms = useServerFn(listForms);
  const fetchCats = useServerFn(listFormCategories);
  const removeForm = useServerFn(deleteForm);
  const cloneFormFn = useServerFn(cloneForm);
  const upsertCat = useServerFn(upsertFormCategory);
  const removeCat = useServerFn(deleteFormCategory);

  const [forms, setForms] = useState<Form[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newForm, setNewForm] = useState(false);
  const [catName, setCatName] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [systemAiOpen, setSystemAiOpen] = useState(false);
  const checkAdmin = useServerFn(amIAdmin);
  const [isAdmin, setIsAdmin] = useState(false);
  // Platform admins can edit the shared form itself: null = closed, "" = new.
  const [systemEditId, setSystemEditId] = useState<string | null>(null);

  async function refresh() {
    const [f, c] = await Promise.all([fetchForms(), fetchCats()]);
    setForms(f as unknown as Form[]);
    setCats(c as Cat[]);
    setLoading(false);
  }
  useEffect(() => {
    refresh();
    checkAdmin().then((r) => setIsAdmin(r.admin)).catch(() => {});
    /* eslint-disable-next-line */
  }, []);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q ? forms.filter((f) => f.name.toLowerCase().includes(q)) : forms;
    const map = new Map<string, { cat: Cat | null; forms: Form[] }>();
    for (const c of cats) map.set(c.id, { cat: c, forms: [] });
    map.set("uncat", { cat: null, forms: [] });
    for (const f of filtered) {
      const key = f.category_id && map.has(f.category_id) ? f.category_id : "uncat";
      map.get(key)!.forms.push(f);
    }
    return Array.from(map.values()).filter((g) => g.forms.length > 0 || g.cat);
  }, [forms, cats, search]);

  async function handleSaveCat() {
    if (!catName.trim()) return;
    await upsertCat({ data: { name: catName.trim() } });
    setCatName("");
    setNewCatOpen(false);
    refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this form?")) return;
    await removeForm({ data: { id } });
    refresh();
  }

  if (systemEditId !== null) {
    return (
      <FormEditor
        mode="system"
        formId={systemEditId}
        onClose={() => { setSystemEditId(null); refresh(); }}
        cats={[]}
      />
    );
  }
  if (editingId !== null) {
    return (
      <FormEditor
        formId={editingId}
        onClose={() => { setEditingId(null); refresh(); }}
        cats={cats}
      />
    );
  }
  if (newForm) {
    return (
      <FormEditor
        formId={""}
        onClose={() => { setNewForm(false); refresh(); }}
        cats={cats}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-12">
      <div>
        <h1 className="text-2xl font-bold">Medical Forms</h1>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-orange-600">Total Categories: {cats.length}</span>{"  "}
          <span className="font-semibold text-orange-600">Total Forms: {forms.length}</span>
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search for form" className="pl-10" />
      </div>

      <RecentSubmissionsPanel />

      <div className="grid grid-cols-2 gap-2">
        <Button variant="default" onClick={() => setNewCatOpen(true)}><Plus className="mr-2 h-4 w-4" />Add Category</Button>
        <Button variant="default" onClick={() => setNewForm(true)}><Plus className="mr-2 h-4 w-4" />Add Form</Button>
      </div>
      <Button variant="outline" className="w-full" onClick={() => setAiOpen(true)}>
        <Sparkles className="mr-2 h-4 w-4" />Generate form with AI
      </Button>
      {isAdmin && (
        <Button variant="outline" className="w-full" onClick={() => setSystemEditId("")}>
          <ShieldCheck className="mr-2 h-4 w-4" />Add system form (admin)
        </Button>
      )}
      {isAdmin && (
        <Button variant="outline" className="w-full" onClick={() => setSystemAiOpen(true)}>
          <Sparkles className="mr-2 h-4 w-4" />Generate system form with AI (admin)
        </Button>
      )}
      <AiGenerateFormDialog
        open={aiOpen}
        onOpenChange={setAiOpen}
        onCreated={(id, openEditor) => { refresh(); if (openEditor && id) setEditingId(id); }}
      />
      {isAdmin && (
        <AiGenerateFormDialog
          mode="system"
          open={systemAiOpen}
          onOpenChange={setSystemAiOpen}
          onCreated={(id, openEditor) => { refresh(); if (openEditor && id) setSystemEditId(id); }}
        />
      )}


      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <Accordion type="multiple" className="divide-y rounded-lg border">
          {grouped.map((g, i) => (
            <AccordionItem key={g.cat?.id ?? `uncat-${i}`} value={g.cat?.id ?? "uncat"} className="border-0 px-4">
              <div className="flex items-center">
                <AccordionTrigger className="flex-1 py-3 hover:no-underline">
                  <span className="text-base font-bold text-left">{g.cat?.name ?? "Uncategorised"}</span>
                </AccordionTrigger>
                {g.cat && (() => {
                  const c = g.cat;
                  return (
                    <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm(`Delete category "${c.name}"? Forms will become uncategorised.`)) return;
                      await removeCat({ data: { id: c.id } });
                      refresh();
                    }}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  );
                })()}
              </div>
              <AccordionContent>
                <div className="space-y-1.5 pb-3">
                  {g.forms.length === 0 ? (
                    <div className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">No forms in this category yet.</div>
                  ) : g.forms.map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-2 rounded-md border p-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{f.name}</div>
                        {f.description && <div className="truncate text-xs text-muted-foreground">{f.description}</div>}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {f.is_system && <Badge variant="secondary" className="text-[10px]">System</Badge>}
                        {f.is_system && isAdmin && (
                          <Button
                            size="icon" variant="ghost" className="h-8 w-8"
                            title="Edit system form for all clinics" aria-label="Edit system form for all clinics"
                            onClick={() => setSystemEditId(f.id)}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingId(f.id)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon" variant="ghost" className="h-8 w-8" title="Clone this form"
                          onClick={async () => {
                            await cloneFormFn({ data: { id: f.id } });
                            toast.success("Cloned to your forms");
                            refresh();
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        {!f.is_system && (
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleDelete(f.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <Dialog open={newCatOpen} onOpenChange={setNewCatOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>New category</DialogTitle></DialogHeader>
          <Input placeholder="e.g. Injections, Skin Treatments" value={catName} onChange={(e) => setCatName(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewCatOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCat}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ============= Recent submissions panel ============= */

function RecentSubmissionsPanel() {
  const fetchRecent = useServerFn(listRecentFormSubmissions);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewId, setViewId] = useState<string | null>(null);

  useEffect(() => {
    fetchRecent({ data: { limit: 10 } })
      .then((r: any) => setRows(r ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [fetchRecent]);

  if (!loading && rows.length === 0) return null;

  return (
    <Accordion type="single" collapsible className="rounded-lg border">
      <AccordionItem value="recent" className="border-0 px-4">
        <AccordionTrigger className="py-3 hover:no-underline">
          <span className="flex items-center gap-2 text-sm font-semibold">
            Recent submissions
            <Badge variant="secondary" className="text-[10px]">{rows.length}</Badge>
          </span>
        </AccordionTrigger>
        <AccordionContent>
          <div className="space-y-1.5 pb-3">
            {loading ? (
              <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin" /></div>
            ) : rows.map((r) => {
              const done = r.status === "submitted";
              return (
                <button
                  key={r.id}
                  onClick={() => setViewId(r.id)}
                  className="flex w-full items-center gap-2 rounded-md border p-2.5 text-left text-sm hover:bg-muted"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{r.template?.name ?? "Form"}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {(r.client?.full_name ?? r.recipient_email ?? "—")} ·{" "}
                      {done && r.submitted_at
                        ? `Completed ${new Date(r.submitted_at).toLocaleDateString()}`
                        : `Sent ${new Date(r.created_at).toLocaleDateString()}`}
                    </div>
                  </div>
                  <Badge variant={done ? "default" : "secondary"} className="text-[10px]">
                    {done ? "Completed" : "Pending"}
                  </Badge>
                </button>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>
      <FormResponseDialog open={!!viewId} onOpenChange={(v) => !v && setViewId(null)} submissionId={viewId} />
    </Accordion>
  );
}


