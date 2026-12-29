import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2, Sparkles, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { generateFormFromUpload } from "@/lib/ai-form-generate.functions";
import { saveForm, saveSystemForm } from "@/lib/medical-forms.functions";

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_DETAILS = 8000;

type Draft = { name: string; description: string; schema: { steps: DraftStep[] } };
type DraftStep = { id: string; title: string; elements: DraftElement[] };
type DraftElement = {
  id: string; type: string; label?: string; text?: string; options?: string[]; required?: boolean;
};

const ANSWER_TYPE: Record<string, string> = {
  field: "Written answer",
  select: "Pick from a list",
  radio: "Choose one",
  checkbox_group: "Tick all that apply",
  checkbox: "Tick box",
  rating: "Rating",
  signature: "Signature",
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Failed to read file"));
    r.readAsDataURL(file);
  });
}

export function AiGenerateFormDialog({
  open, onOpenChange, onCreated, mode = "clinic",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Called after the form is saved; `openEditor` is true when the user asked to keep editing it. */
  onCreated: (id: string | undefined, openEditor: boolean) => void;
  /** "system" saves a shared form for every clinic (platform admins only). */
  mode?: "clinic" | "system";
}) {
  const systemMode = mode === "system";
  const generate = useServerFn(generateFormFromUpload);
  const save = useServerFn(saveForm);
  const saveSystem = useServerFn(saveSystemForm);

  const [files, setFiles] = useState<File[]>([]);
  const [notes, setNotes] = useState("");
  const [changes, setChanges] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"input" | "preview">("input");
  const [preview, setPreview] = useState<Draft | null>(null);

  function reset() {
    setFiles([]); setNotes(""); setChanges(""); setBusy(false); setStep("input"); setPreview(null);
  }

  async function handleGenerate(revise: boolean) {
    if (!files.length && !notes.trim()) {
      toast.error("Describe the form you want, or upload a photo or PDF.");
      return;
    }
    if (revise && !changes.trim()) {
      toast.error("Say what you'd like changed first.");
      return;
    }
    const tooBig = files.find((f) => f.size > MAX_BYTES);
    if (tooBig) {
      toast.error(`"${tooBig.name}" is too large (max 15MB).`);
      return;
    }
    setBusy(true);
    try {
      const encoded = await Promise.all(
        files.map(async (f) => ({ dataUrl: await readFileAsDataUrl(f), name: f.name })),
      );
      const out = await generate({
        data: revise && preview
          ? { files: encoded, notes, previous: preview, changes }
          : { files: encoded, notes },
      });
      setPreview(out as Draft);
      setChanges("");
      setStep("preview");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to generate form");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(openEditor: boolean) {
    if (!preview) return;
    setBusy(true);
    try {
      const res = systemMode
        ? await saveSystem({ data: {
            name: preview.name.trim(),
            description: preview.description || null,
            validity: "always_required",
            schema: preview.schema,
          } })
        : await save({ data: {
            name: preview.name,
            description: preview.description || null,
            schema: preview.schema,
            validity: "always_required",
            treatment_ids: [],
          } });
      toast.success(systemMode ? "System form created for every clinic." : "Form created — open it to edit anything.");
      onCreated(res.id, openEditor);
      onOpenChange(false);
      reset();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  const steps = preview?.schema.steps ?? [];
  const totalFields = steps.reduce((n, s) => n + s.elements.length, 0);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (busy) return; onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            {systemMode ? "Generate system form with AI" : "Generate form with AI"}
          </DialogTitle>
          <DialogDescription>
            {systemMode
              ? "Tell AI exactly what the form should contain. You review the draft before it is shared with every clinic."
              : "Tell AI exactly what the form should contain, or upload an existing form. You review the draft before saving."}
          </DialogDescription>
        </DialogHeader>

        {step === "input" ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ai-form-details">What should this form cover?</Label>
              <Textarea
                id="ai-form-details"
                placeholder={"e.g. Body dysmorphia screening form for dermal filler patients.\n\nSections: About you, Body image screening, Mood and anxiety, Declaration.\nInclude these questions word for word: \"Do you worry a lot about how you look?\" (Yes / No) …\nMake every screening question required. Add a warning that answers may mean treatment is postponed. End with a signature."}
                value={notes}
                maxLength={MAX_DETAILS}
                onChange={(e) => setNotes(e.target.value)}
                rows={9}
              />
              <p className="text-xs text-muted-foreground">
                The more specific, the better: the treatment, the sections you want, exact questions or wording,
                answer choices, which questions are required, warnings to show, and anything to leave out.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Existing form to copy (optional)</Label>
              {files.length > 0 && (
                <div className="space-y-1.5">
                  {files.map((f, idx) => (
                    <div key={idx} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border p-2 text-sm">
                      <span className="truncate">{f.name}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        aria-label={`Remove ${f.name}`}
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <label className="flex cursor-pointer flex-col items-center gap-1 rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground hover:bg-muted/50">
                <Upload className="h-5 w-5" />
                <span>{files.length ? "Add more files" : "Upload photos or PDFs"}</span>
                <span className="text-xs">JPG, PNG or PDF · up to 15MB each · multiple allowed</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []);
                    if (picked.length) setFiles((prev) => [...prev, ...picked]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        ) : preview ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="ai-form-name">Form name</Label>
              <Input id="ai-form-name" value={preview.name} onChange={(e) => setPreview({ ...preview, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ai-form-description">Description</Label>
              <Input id="ai-form-description" value={preview.description} onChange={(e) => setPreview({ ...preview, description: e.target.value })} />
            </div>

            <div className="rounded-md border">
              <div className="border-b bg-muted/30 px-3 py-2 text-sm font-medium">
                Draft · {steps.length} section{steps.length === 1 ? "" : "s"} · {totalFields} item{totalFields === 1 ? "" : "s"}
              </div>
              <div className="max-h-[38dvh] space-y-3 overflow-y-auto p-3" data-testid="ai-form-draft">
                {steps.map((s) => (
                  <div key={s.id}>
                    <div className="text-sm font-semibold">{s.title}</div>
                    <ul className="mt-1 space-y-1 text-sm">
                      {s.elements.map((el) => <DraftRow key={el.id} el={el} />)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ai-form-changes">Want something changed?</Label>
              <Textarea
                id="ai-form-changes"
                placeholder='e.g. "Add a question about previous cosmetic procedures. Remove the rating question. Make the GP details optional."'
                value={changes}
                maxLength={MAX_DETAILS}
                onChange={(e) => setChanges(e.target.value)}
                rows={3}
              />
              <Button variant="outline" size="sm" onClick={() => handleGenerate(true)} disabled={busy || !changes.trim()}>
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                Update draft
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              {systemMode
                ? "Saving shares this form with every clinic straight away. Nothing is shared until you save."
                : "Nothing is saved until you press save. You can fine-tune every question in the editor afterwards."}
            </p>
          </div>
        ) : null}

        <DialogFooter>
          {step === "input" ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
              <Button onClick={() => handleGenerate(false)} disabled={busy}>
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                {busy ? "Writing your form…" : "Generate"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep("input")} disabled={busy}>Back</Button>
              <Button variant="outline" onClick={() => handleSave(true)} disabled={busy || !preview?.name.trim()}>
                Save &amp; open editor
              </Button>
              <Button onClick={() => handleSave(false)} disabled={busy || !preview?.name.trim()}>
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {systemMode ? "Save system form" : "Save form"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DraftRow({ el }: { el: DraftElement }) {
  if (el.type === "separator" || el.type === "space") return null;
  if (el.type === "heading") {
    return <li className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{el.text}</li>;
  }
  if (el.type === "paragraph" || el.type === "info") {
    return <li className="text-xs text-muted-foreground">{el.text}</li>;
  }
  const kind = ANSWER_TYPE[el.type] ?? "Question";
  return (
    <li className="rounded-md bg-muted/40 px-2 py-1.5">
      <div>
        {el.label}
        {el.required ? <span className="text-destructive"> *</span> : null}
      </div>
      <div className="text-xs text-muted-foreground">
        {kind}
        {el.options?.length ? ` · ${el.options.join(" / ")}` : ""}
      </div>
    </li>
  );
}
