import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getForm, saveForm, saveSystemForm } from "@/lib/medical-forms.functions";
import { isEditableFormSchema } from "@/lib/system-medical-forms";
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
import { AiGenerateFormDialog } from "@/components/medical-forms/AiGenerateFormDialog";
import { PROFILE_FIELDS, detectProfileField, profileFieldLabel, type ProfileFieldSetting } from "@/lib/form-profile-fields";

/* ---------- Schema types ---------- */
type ElType =
  | "heading" | "paragraph" | "field" | "select" | "checkbox" | "separator"
  | "space" | "signature" | "radio" | "checkbox_group" | "info" | "rating";
type FormElement = {
  id: string;
  type: ElType;
  label?: string;
  placeholder?: string;
  helpText?: string;
  required?: boolean;
  options?: string[];
  text?: string;
  level?: 1 | 2 | 3;
  fieldType?: "text" | "email" | "tel" | "number" | "date" | "textarea";
  /** Patient-profile detail this answer fills when blank there; unset = judged from the wording, "none" = never. */
  profileField?: ProfileFieldSetting;
  variant?: "info" | "warning" | "success";
  max?: number;
  /** Conditional visibility: only show when answer to `showIfId` equals `equals` (string match, or contained for multi-choice). */
  logic?: { showIfId: string; equals: string } | null;
};
type FormStep = { id: string; title: string; elements: FormElement[] };
export type FormSchema = { steps: FormStep[] };


function nid() { return Math.random().toString(36).slice(2, 9); }

function defaultSchema(): FormSchema {
  return {
    steps: [{
      id: nid(),
      title: "About You",
      elements: [
        { id: nid(), type: "heading", text: "About You", level: 2 },
        { id: nid(), type: "field", label: "Name", required: true, fieldType: "text" },
        { id: nid(), type: "field", label: "Phone Number", required: true, fieldType: "tel", placeholder: "+44XXXXXXXXXX" },
        { id: nid(), type: "field", label: "Email Address", required: true, fieldType: "email" },
        { id: nid(), type: "select", label: "Gender", required: true, options: ["Female", "Male", "Non-binary", "Other"] },
        { id: nid(), type: "field", label: "DOB", required: true, fieldType: "date" },
        { id: nid(), type: "field", label: "Address", fieldType: "textarea" },
      ],
    }],
  };
}

export type Cat = { id: string; name: string };

/* ============= Form Editor ============= */

export function FormEditor({ formId, onClose, cats, mode = "clinic" }: {
  formId: string;
  onClose: () => void;
  cats: Cat[];
  /** "system" edits the shared form itself for every clinic (platform admins only). */
  mode?: "clinic" | "system";
}) {
  const systemMode = mode === "system";
  const saveSystem = useServerFn(saveSystemForm);
  const [legacy, setLegacy] = useState(false);
  const fetchOne = useServerFn(getForm);
  const save = useServerFn(saveForm);
  const fetchTreatments = useServerFn(getMyTreatments);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [validity, setValidity] = useState("always_required");
  const [schema, setSchema] = useState<FormSchema>(defaultSchema());
  const [treatments, setTreatments] = useState<{ id: string; name: string }[]>([]);
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([]);
  const [isSystem, setIsSystem] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerStep, setPickerStep] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const tr: any = systemMode ? [] : await fetchTreatments();
      const trs = (tr ?? []) as { id: string; name: string }[];
      setTreatments(trs);
      if (formId) {
        const row: any = await fetchOne({ data: { id: formId } });
        setName(row.name);
        setDescription(row.description ?? "");
        setCategoryId(row.category_id ?? null);
        setValidity(row.validity ?? "always_required");
        setIsSystem(!!row.is_system && !systemMode);
        const sc = row.schema && typeof row.schema === "object" && Array.isArray(row.schema.steps) ? row.schema : defaultSchema();
        setSchema(sc);
        if (systemMode && !isEditableFormSchema(row.schema)) setLegacy(true);
        const myIds = new Set(trs.map((t) => t.id));
        const linked = (row.treatment_medical_forms ?? [])
          .map((x: any) => x.treatment_id as string)
          .filter((id: string) => myIds.has(id));
        setSelectedTreatments(linked);
      }
    })();
    // eslint-disable-next-line
  }, [formId]);

  async function handleSave() {
    if (!name.trim()) { toast.error("Name is required"); return; }
    setSaving(true);
    try {
      if (systemMode) {
        if (legacy) { toast.error("This form can't be edited here"); return; }
        await saveSystem({ data: {
          id: formId || undefined,
          name: name.trim(),
          description: description || null,
          validity,
          schema,
        } });
        toast.success("System form saved");
        onClose();
        return;
      }
      await save({ data: {
        id: formId || undefined,
        name: name.trim(),
        description: description || null,
        category_id: categoryId,
        validity,
        schema,
        treatment_ids: selectedTreatments,
      } });
      toast.success("Form saved");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally { setSaving(false); }
  }

  function updateStep(idx: number, updater: (s: FormStep) => FormStep) {
    setSchema((s) => ({ ...s, steps: s.steps.map((st, i) => i === idx ? updater(st) : st) }));
  }
  function addStep() {
    setSchema((s) => ({ ...s, steps: [...s.steps, { id: nid(), title: `Step ${s.steps.length + 1}`, elements: [] }] }));
  }
  function removeStep(idx: number) {
    if (schema.steps.length <= 1) { toast.error("At least one step required"); return; }
    setSchema((s) => ({ ...s, steps: s.steps.filter((_, i) => i !== idx) }));
  }

  function addElement(stepId: string, type: ElType) {
    const base: FormElement = (() => {
      switch (type) {
        case "heading": return { id: nid(), type, text: "Heading", level: 2 };
        case "paragraph": return { id: nid(), type, text: "Paragraph text…" };
        case "field": return { id: nid(), type, label: "Field", fieldType: "text" };
        case "select": return { id: nid(), type, label: "Select", options: ["Option 1", "Option 2"] };
        case "radio": return { id: nid(), type, label: "Choose one", options: ["Yes", "No"] };
        case "checkbox_group": return { id: nid(), type, label: "Select all that apply", options: ["Option 1", "Option 2"] };
        case "checkbox": return { id: nid(), type, label: "I agree" };
        case "info": return { id: nid(), type, text: "Helpful info for the patient.", variant: "info" };
        case "rating": return { id: nid(), type, label: "Rate", max: 5 };
        case "separator": return { id: nid(), type };
        case "space": return { id: nid(), type };
        case "signature": return { id: nid(), type, label: "Signature" };
        default: return { id: nid(), type: "paragraph", text: "" };
      }
    })();
    setSchema((s) => ({
      ...s,
      steps: s.steps.map((st) => st.id === stepId ? { ...st, elements: [...st.elements, base] } : st),
    }));
    setPickerStep(null);
  }

  function duplicateElement(stepId: string, elId: string) {
    setSchema((s) => ({
      ...s,
      steps: s.steps.map((st) => {
        if (st.id !== stepId) return st;
        const i = st.elements.findIndex((e) => e.id === elId);
        if (i < 0) return st;
        const copy = { ...st.elements[i], id: nid() };
        const arr = [...st.elements];
        arr.splice(i + 1, 0, copy);
        return { ...st, elements: arr };
      }),
    }));
  }

  function updateElement(stepId: string, elId: string, patch: Partial<FormElement>) {
    setSchema((s) => ({
      ...s,
      steps: s.steps.map((st) => st.id !== stepId ? st : {
        ...st, elements: st.elements.map((el) => el.id === elId ? { ...el, ...patch } : el),
      }),
    }));
  }
  function removeElement(stepId: string, elId: string) {
    setSchema((s) => ({
      ...s,
      steps: s.steps.map((st) => st.id !== stepId ? st : { ...st, elements: st.elements.filter((el) => el.id !== elId) }),
    }));
  }
  function moveElement(stepId: string, elId: string, dir: -1 | 1) {
    setSchema((s) => ({
      ...s,
      steps: s.steps.map((st) => {
        if (st.id !== stepId) return st;
        const i = st.elements.findIndex((e) => e.id === elId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= st.elements.length) return st;
        const arr = [...st.elements];
        [arr[i], arr[j]] = [arr[j], arr[i]];
        return { ...st, elements: arr };
      }),
    }));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Button size="icon" variant="ghost" onClick={onClose}><X className="h-5 w-5" /></Button>
        <h1 className="truncate text-xl font-bold">{systemMode ? (formId ? "Edit system form" : "Add system form") : isSystem ? "Attach system form" : formId ? "Edit Form" : "Add Form"}</h1>
        <Button onClick={handleSave} disabled={saving || legacy}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Save
        </Button>
      </header>

      {isSystem && (
        <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
          This is a system form — the content is read-only. You can still attach it to your treatments below.
        </div>
      )}

      {systemMode && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          {legacy
            ? "This form was built in an older layout and can't be edited here. You can still preview it."
            : "This is a shared system form. Changes apply straight away to every clinic that uses it, including forms already sent to patients."}
        </div>
      )}

      <Card className="space-y-3 p-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name of the template" disabled={isSystem} />
        </Field>
        <Field label="Validity">
          <Select value={validity} onValueChange={setValidity} disabled={isSystem}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="always_required">Always Required</SelectItem>
              <SelectItem value="once_per_year">Once per year</SelectItem>
              <SelectItem value="once_per_6_months">Once per 6 months</SelectItem>
              <SelectItem value="once_per_3_months">Once per 3 months</SelectItem>
              <SelectItem value="once">Once only</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {!systemMode && (<>
        <Field label="Add to a category">
          <Select value={categoryId ?? "none"} onValueChange={(v) => setCategoryId(v === "none" ? null : v)} disabled={isSystem}>
            <SelectTrigger><SelectValue placeholder="Choose a category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No category</SelectItem>
              {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label={`Services (${selectedTreatments.length} selected)`}>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
            {treatments.length === 0 ? (
              <div className="p-2 text-xs text-muted-foreground">No treatments yet</div>
            ) : treatments.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded p-1.5 text-sm hover:bg-muted">
                <Checkbox checked={selectedTreatments.includes(t.id)} onCheckedChange={(c) => {
                  setSelectedTreatments((s) => c ? [...s, t.id] : s.filter((x) => x !== t.id));
                }} />
                <span>{t.name}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">When booked, the patient gets a link to fill this form before their appointment.</p>
        </Field>
        </>)}
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold">Form Template</h2>
        <Button variant="link" size="sm" onClick={() => setPreviewOpen(true)}>Preview</Button>
      </div>
      <PreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} schema={schema} name={name} />
      {legacy ? null : isSystem ? (
        <div className="rounded-md border bg-muted/20 p-4 text-xs text-muted-foreground">
          System forms cannot be edited. Click <span className="font-medium">Preview</span> to see the questions patients will answer, or use the library on the previous screen to copy this into your own editable form.
        </div>
      ) : (

      <div className="space-y-4">
        {schema.steps.map((step, idx) => (
          <Card key={step.id} className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-orange-400 text-xs font-bold text-orange-500">{idx + 1}</div>
              <Input
                value={step.title}
                onChange={(e) => updateStep(idx, (s) => ({ ...s, title: e.target.value }))}
                className="flex-1 border-0 bg-transparent text-base font-bold focus-visible:ring-0"
              />
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => removeStep(idx)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>

            {step.elements.length === 0 && (
              <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
                No elements yet — add one below.
              </div>
            )}

            {step.elements.map((el) => (
              <ElementEditor
                key={el.id}
                element={el}
                siblings={step.elements.filter((x) => x.id !== el.id)}
                onChange={(patch) => updateElement(step.id, el.id, patch)}
                onRemove={() => removeElement(step.id, el.id)}
                onMove={(d) => moveElement(step.id, el.id, d)}
                onDuplicate={() => duplicateElement(step.id, el.id)}
              />
            ))}


            <Button variant="outline" className="w-full" onClick={() => setPickerStep(step.id)}>
              <Plus className="mr-2 h-4 w-4" />Add Item
            </Button>
          </Card>
        ))}

        <Button variant="outline" className="w-full border-dashed" onClick={addStep}>
          <Plus className="mr-2 h-4 w-4" />Add Step
        </Button>
      </div>
      )}

      <ElementPicker
        open={!!pickerStep}
        onClose={() => setPickerStep(null)}
        onPick={(t) => pickerStep && addElement(pickerStep, t)}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-sm font-bold">{label}</Label>{children}</div>;
}

const TYPE_META: Record<ElType, { label: string; icon: any; tint: string }> = {
  heading: { label: "Heading", icon: Heading1, tint: "bg-amber-100 text-amber-700" },
  paragraph: { label: "Paragraph", icon: TypeIcon, tint: "bg-slate-100 text-slate-700" },
  field: { label: "Input field", icon: TextCursorInput, tint: "bg-blue-100 text-blue-700" },
  select: { label: "Dropdown", icon: ListChecks, tint: "bg-indigo-100 text-indigo-700" },
  radio: { label: "Single choice", icon: CircleDot, tint: "bg-violet-100 text-violet-700" },
  checkbox_group: { label: "Multi choice", icon: ListTodo, tint: "bg-emerald-100 text-emerald-700" },
  checkbox: { label: "Agreement", icon: CheckSquare, tint: "bg-emerald-100 text-emerald-700" },
  info: { label: "Info banner", icon: Info, tint: "bg-sky-100 text-sky-700" },
  rating: { label: "Rating", icon: Star, tint: "bg-yellow-100 text-yellow-700" },
  signature: { label: "Signature", icon: Signature, tint: "bg-rose-100 text-rose-700" },
  separator: { label: "Divider", icon: Minus, tint: "bg-slate-100 text-slate-500" },
  space: { label: "Spacer", icon: MoveVertical, tint: "bg-slate-100 text-slate-500" },
};

function OptionsEditor({ options, onChange }: { options: string[]; onChange: (next: string[]) => void }) {
  const list = options ?? [];
  function update(i: number, v: string) { onChange(list.map((o, idx) => idx === i ? v : o)); }
  function remove(i: number) { onChange(list.filter((_, idx) => idx !== i)); }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const arr = [...list]; [arr[i], arr[j]] = [arr[j], arr[i]]; onChange(arr);
  }
  function add() { onChange([...list, `Option ${list.length + 1}`]); }
  return (
    <div className="space-y-1.5">
      {list.length === 0 && (
        <div className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">No options yet</div>
      )}
      {list.map((opt, i) => (
        <div key={i} className="flex items-center gap-1.5 rounded-md border bg-background p-1.5">
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">{i + 1}</span>
          <Input
            value={opt}
            onChange={(e) => update(i, e.target.value)}
            className="h-8 flex-1 border-0 bg-transparent px-1 text-sm focus-visible:ring-0"
            placeholder={`Option ${i + 1}`}
          />
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(i, -1)} disabled={i === 0}><ChevronUp className="h-3 w-3" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(i, 1)} disabled={i === list.length - 1}><ChevronDown className="h-3 w-3" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => remove(i)}><X className="h-3 w-3" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full border-dashed" onClick={add}>
        <Plus className="mr-1.5 h-3.5 w-3.5" />Add option
      </Button>
    </div>
  );
}

function ElementEditor({ element, siblings, onChange, onRemove, onMove, onDuplicate }: {
  element: FormElement;
  siblings: FormElement[];
  onChange: (p: Partial<FormElement>) => void;
  onRemove: () => void;
  onMove: (d: -1 | 1) => void;
  onDuplicate: () => void;
}) {
  const meta = TYPE_META[element.type];
  const Icon = meta.icon;
  const hasLabel = ["field", "select", "radio", "checkbox_group", "checkbox", "signature", "rating"].includes(element.type);
  const hasOptions = element.type === "select" || element.type === "radio" || element.type === "checkbox_group";
  const canRequire = ["field", "select", "radio", "checkbox_group", "checkbox", "signature", "rating"].includes(element.type);

  return (
    <div className="group space-y-2.5 rounded-lg border bg-background p-3 shadow-sm">
      <div className="flex items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.tint}`}>
          <Icon className="h-3 w-3" /> {meta.label}
        </span>
        <div className="ml-auto flex items-center gap-0.5">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onMove(-1)} title="Move up"><ChevronUp className="h-3.5 w-3.5" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onMove(1)} title="Move down"><ChevronDown className="h-3.5 w-3.5" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onDuplicate} title="Duplicate"><Copy className="h-3.5 w-3.5" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={onRemove} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      {element.type === "heading" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Input value={element.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} placeholder="Heading text" />
          <Select value={String(element.level ?? 2)} onValueChange={(v) => onChange({ level: Number(v) as 1 | 2 | 3 })}>
            <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="1">H1</SelectItem><SelectItem value="2">H2</SelectItem><SelectItem value="3">H3</SelectItem></SelectContent>
          </Select>
        </div>
      )}

      {element.type === "paragraph" && (
        <RichTextEditor value={element.text ?? ""} onChange={(html) => onChange({ text: html })} />
      )}

      {element.type === "info" && (
        <div className="space-y-2">
          <RichTextEditor value={element.text ?? ""} onChange={(html) => onChange({ text: html })} />
          <Select value={element.variant ?? "info"} onValueChange={(v) => onChange({ variant: v as any })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="info">Info (blue)</SelectItem>
              <SelectItem value="warning">Warning (amber)</SelectItem>
              <SelectItem value="success">Success (green)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {hasLabel && (
        <Input
          value={element.label ?? ""}
          onChange={(e) => onChange({ label: e.target.value })}
          placeholder={element.type === "checkbox" ? "Checkbox label e.g. I agree…" : "Question / label"}
        />
      )}

      {element.type === "field" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Select value={element.fieldType ?? "text"} onValueChange={(v) => onChange({ fieldType: v as any })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Short text</SelectItem>
                <SelectItem value="textarea">Long text</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="tel">Phone</SelectItem>
                <SelectItem value="number">Number</SelectItem>
                <SelectItem value="date">Date</SelectItem>
              </SelectContent>
            </Select>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Hint text (shown in grey inside the empty answer box — optional)</Label>
              <Input value={element.placeholder ?? ""} onChange={(e) => onChange({ placeholder: e.target.value })} placeholder="e.g. Type your answer here…" />
            </div>
          </div>
          <ProfileFieldPicker element={element} onChange={onChange} />
        </div>
      )}

      {hasOptions && (
        <OptionsEditor options={element.options ?? []} onChange={(opts) => onChange({ options: opts })} />
      )}

      {element.type === "rating" && (
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Max stars</Label>
          <Input
            type="number" min={3} max={10}
            value={element.max ?? 5}
            onChange={(e) => onChange({ max: Math.max(3, Math.min(10, Number(e.target.value) || 5)) })}
            className="w-20"
          />
        </div>
      )}

      {(canRequire || hasLabel) && element.type !== "heading" && element.type !== "paragraph" && element.type !== "info" && element.type !== "separator" && element.type !== "space" && (
        <div className="flex flex-wrap items-center gap-3 border-t pt-2">
          <Input
            value={element.helpText ?? ""}
            onChange={(e) => onChange({ helpText: e.target.value })}
            placeholder="Help text (optional)"
            className="h-8 flex-1 text-xs"
          />
          {canRequire && (
            <label className="flex items-center gap-1.5 text-xs font-medium">
              <Checkbox checked={!!element.required} onCheckedChange={(c) => onChange({ required: !!c })} />
              Required
            </label>
          )}
        </div>
      )}

      {(element.type === "separator" || element.type === "space") && (
        <div className="text-xs italic text-muted-foreground">Visual element — no settings.</div>
      )}

      {/* Conditional logic */}
      {element.type !== "heading" && element.type !== "separator" && element.type !== "space" && (
        <ConditionalLogicEditor element={element} siblings={siblings} onChange={onChange} />
      )}
    </div>
  );
}

function ConditionalLogicEditor({ element, siblings, onChange }: {
  element: FormElement; siblings: FormElement[]; onChange: (p: Partial<FormElement>) => void;
}) {
  const candidates = siblings.filter((s) =>
    s.type === "select" || s.type === "radio" || s.type === "checkbox_group" || s.type === "checkbox"
  );
  const logic = element.logic ?? null;
  const target = candidates.find((c) => c.id === logic?.showIfId);
  const opts = target?.type === "checkbox" ? ["Checked"] : (target?.options ?? []);
  if (candidates.length === 0 && !logic) return null;
  return (
    <div className="rounded-md border border-dashed bg-muted/30 p-2 space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Conditional logic</Label>
        {logic && (
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => onChange({ logic: null })}>Clear</Button>
        )}
      </div>
      {candidates.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">Add a dropdown, choice or agreement above this item to use logic.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Select value={logic?.showIfId ?? "__none__"} onValueChange={(v) => onChange({ logic: v === "__none__" ? null : { showIfId: v, equals: "" } })}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Show if…" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">Always show</SelectItem>
              {candidates.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.label || "(no label)"}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {logic && (
            <Select value={logic.equals || "__pick__"} onValueChange={(v) => onChange({ logic: { ...logic, equals: v === "__pick__" ? "" : v } })}>
              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="equals…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__pick__">— choose value —</SelectItem>
                {opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
      )}
    </div>
  );
}

function ElementPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (t: ElType) => void }) {
  const groups: { title: string; items: ElType[] }[] = [
    { title: "Inputs", items: ["field", "select", "radio", "checkbox_group", "checkbox", "rating", "signature"] },
    { title: "Content", items: ["heading", "paragraph", "info"] },
    { title: "Layout", items: ["separator", "space"] },
  ];
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Add element</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.title} className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.title}</div>
              <div className="grid grid-cols-3 gap-2">
                {g.items.map((type) => {
                  const m = TYPE_META[type];
                  const Icon = m.icon;
                  return (
                    <button
                      key={type}
                      onClick={() => onPick(type)}
                      className="flex flex-col items-center gap-1.5 rounded-xl border bg-background p-3 transition hover:border-primary hover:shadow-md active:scale-95"
                    >
                      <span className={`grid h-9 w-9 place-items-center rounded-full ${m.tint}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PreviewDialog({
  open, onOpenChange, schema, name,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  schema: FormSchema;
  name: string;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>({});
  useEffect(() => { if (open) { setStepIdx(0); setResponses({}); } }, [open]);

  const steps = schema.steps ?? [];
  const step = steps[stepIdx];
  const isLast = stepIdx === steps.length - 1;

  function isVisible(el: FormElement): boolean {
    if (!el.logic || !el.logic.showIfId) return true;
    const v = responses[el.logic.showIfId];
    const target = el.logic.equals;
    if (!target) return true;
    if (Array.isArray(v)) return v.includes(target);
    if (typeof v === "boolean") return (target === "Checked") === v;
    return String(v ?? "") === target;
  }

  function setField(id: string, v: any) {
    setResponses((s) => ({ ...s, [id]: v }));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Preview — {name || "Untitled form"}</DialogTitle>
        </DialogHeader>

        {!step ? (
          <p className="text-sm text-muted-foreground">No steps to preview.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              Step {stepIdx + 1} of {steps.length}
              <div className="ml-auto flex gap-1">
                {steps.map((_, i) => (
                  <span key={i} className={`h-1.5 w-6 rounded ${i <= stepIdx ? "bg-primary" : "bg-muted"}`} />
                ))}
              </div>
            </div>

            <Card className="space-y-4 p-5">
              <h2 className="text-lg font-bold">{step.title}</h2>
              {step.elements.filter(isVisible).map((el) => (
                <PreviewElement key={el.id} el={el} value={responses[el.id]} onChange={(v) => setField(el.id, v)} />
              ))}
            </Card>

            <div className="flex gap-2">
              {stepIdx > 0 && (
                <Button variant="outline" className="flex-1" onClick={() => setStepIdx((i) => i - 1)}>Back</Button>
              )}
              <Button
                className="flex-1"
                onClick={() => {
                  if (isLast) { toast.success("End of preview"); onOpenChange(false); }
                  else setStepIdx((i) => i + 1);
                }}
              >
                {isLast ? "Finish" : "Next"}
              </Button>
            </div>
            <p className="text-center text-[11px] text-muted-foreground">Preview only — nothing is submitted.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PreviewElement({ el, value, onChange }: { el: FormElement; value: any; onChange: (v: any) => void }) {
  const reqMark = el.required ? <span className="text-destructive"> *</span> : null;
  const help = el.helpText ? <p className="text-xs text-muted-foreground">{el.helpText}</p> : null;

  if (el.type === "heading") {
    const T = (el.level === 1 ? "h1" : el.level === 3 ? "h3" : "h2") as any;
    const cls = el.level === 1 ? "text-2xl font-bold" : el.level === 3 ? "text-base font-bold" : "text-lg font-bold";
    return <T className={cls}>{el.text}</T>;
  }
  if (el.type === "paragraph") {
    return <SafeHtml html={el.text} className="prose prose-sm max-w-none text-sm text-muted-foreground [&_p]:my-2 [&_strong]:text-foreground" />;
  }
  if (el.type === "info") {
    const tones: Record<string, string> = {
      info: "border-sky-300 bg-sky-50 text-sky-900",
      warning: "border-amber-300 bg-amber-50 text-amber-900",
      success: "border-emerald-300 bg-emerald-50 text-emerald-900",
    };
    return (
      <SafeHtml
        html={el.text}
        className={`prose prose-sm max-w-none rounded-md border p-3 text-sm [&_p]:my-2 ${tones[el.variant ?? "info"]}`}
      />
    );
  }
  if (el.type === "separator") return <hr />;
  if (el.type === "space") return <div className="h-3" />;
  if (el.type === "field") {
    const t = el.fieldType ?? "text";
    return (
      <div className="space-y-1.5">
        <Label className="text-sm">{el.label}{reqMark}</Label>
        {t === "textarea" ? (
          <Textarea rows={3} placeholder={el.placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <Input type={t} placeholder={el.placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
        )}
        {help}
      </div>
    );
  }
  if (el.type === "select") {
    return (
      <div className="space-y-1.5">
        <Label className="text-sm">{el.label}{reqMark}</Label>
        <Select value={value ?? ""} onValueChange={onChange}>
          <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
          <SelectContent>
            {(el.options ?? []).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>
        {help}
      </div>
    );
  }
  if (el.type === "radio") {
    return (
      <div className="space-y-1.5">
        <Label className="text-sm">{el.label}{reqMark}</Label>
        <div className="space-y-1.5">
          {(el.options ?? []).map((o) => (
            <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-md border p-2.5 text-sm ${value === o ? "border-primary bg-primary/5" : ""}`}>
              <input type="radio" name={el.id} checked={value === o} onChange={() => onChange(o)} />
              <span>{o}</span>
            </label>
          ))}
        </div>
        {help}
      </div>
    );
  }
  if (el.type === "checkbox_group") {
    const arr: string[] = Array.isArray(value) ? value : [];
    return (
      <div className="space-y-1.5">
        <Label className="text-sm">{el.label}{reqMark}</Label>
        <div className="space-y-1.5">
          {(el.options ?? []).map((o) => {
            const checked = arr.includes(o);
            return (
              <label key={o} className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-sm ${checked ? "border-primary bg-primary/5" : ""}`}>
                <Checkbox className="mt-0.5" checked={checked} onCheckedChange={(c) => onChange(c ? [...arr, o] : arr.filter((x) => x !== o))} />
                <span>{o}</span>
              </label>
            );
          })}
        </div>
        {help}
      </div>
    );
  }
  if (el.type === "checkbox") {
    return (
      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm">
          <Checkbox className="mt-0.5" checked={!!value} onCheckedChange={(c) => onChange(!!c)} />
          <span>{el.label}{reqMark}</span>
        </label>
        {help}
      </div>
    );
  }
  if (el.type === "rating") {
    const max = el.max ?? 5;
    const v = Number(value) || 0;
    return (
      <div className="space-y-1.5">
        <Label className="text-sm">{el.label}{reqMark}</Label>
        <div className="flex gap-1">
          {Array.from({ length: max }).map((_, i) => (
            <button key={i} type="button" onClick={() => onChange(i + 1)} className="text-2xl leading-none">
              <span className={i < v ? "text-amber-500" : "text-muted-foreground/40"}>★</span>
            </button>
          ))}
        </div>
        {help}
      </div>
    );
  }
  if (el.type === "signature") {
    return (
      <div className="space-y-1.5">
        <Label className="text-sm">{el.label}{reqMark}</Label>
        <SignaturePad
          value={typeof value === "string" && value.startsWith("data:image") ? value : null}
          onChange={(v) => onChange(v ?? "")}
        />
        {help}
      </div>
    );
  }
  return null;
}

/** Lets the practitioner choose which patient detail a question fills in on the patient's profile. */
function ProfileFieldPicker({ element, onChange }: { element: FormElement; onChange: (patch: Partial<FormElement>) => void }) {
  const detected = detectProfileField(element.label);
  const setting = element.profileField;
  const hint = setting === "none"
    ? "This answer stays on the form only."
    : setting
      ? "Fills this detail on the patient's profile when it is blank there. Details already on file are never replaced."
      : detected
        ? `Automatic: fills ${profileFieldLabel(detected)} on the patient's profile when it is blank there.`
        : "Automatic: this answer stays on the form only. Pick a detail to save it to the patient's profile.";
  return (
    <div className="space-y-1">
      <Label className="text-[11px] text-muted-foreground">Save answer to patient profile</Label>
      <Select
        value={setting ?? "auto"}
        onValueChange={(v) => {
          if (v === "auto") onChange({ profileField: undefined });
          else onChange({ profileField: v as ProfileFieldSetting });
        }}
      >
        <SelectTrigger aria-label="Save answer to patient profile"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="auto">Automatic{detected ? ` (${profileFieldLabel(detected)})` : ""}</SelectItem>
          {PROFILE_FIELDS.map((f) => (
            <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
          ))}
          <SelectItem value="none">Don't save to profile</SelectItem>
        </SelectContent>
      </Select>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}
