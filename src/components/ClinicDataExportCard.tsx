import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import JSZip from "jszip";
import { Download, Archive } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getClinicExport } from "@/lib/clinic-export.functions";
import { faceMapSvg, faceMapsHtml, hasMarks } from "@/lib/face-map-svg";
import realisticFace from "@/assets/face-map-realistic.jpg";

async function toDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => ok(null); r.readAsDataURL(blob); });
  } catch { return null; }
}

type Row = Record<string, any>;

function csvCell(v: unknown): string {
  if (v == null) return "";
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: Row[], columns: string[]): string {
  return "\uFEFF" + [columns.join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))].join("\r\n");
}

function safeName(s: string): string {
  return (s || "Unnamed").replace(/[\\/:*?"<>|]+/g, "-").trim().slice(0, 80) || "Unnamed";
}

function money(v: unknown) {
  return v == null ? "" : (Number(v) / 100).toFixed(2);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}


type FormEl = { id: string; type: string; label?: string; text?: string };

function formElements(schema: any): FormEl[] {
  if (!schema) return [];
  if (Array.isArray(schema.steps)) return schema.steps.flatMap((st: any) => st.elements ?? []);
  if (Array.isArray(schema.elements)) return schema.elements;
  return [];
}

function answerText(v: unknown): string {
  if (v == null || v === "") return "—";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "None of the above";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "string" && v.startsWith("data:image")) return "[Signature captured]";
  if (typeof v === "object") return "dataUrl" in (v as any) ? "[Signature captured]" : JSON.stringify(v);
  return String(v).trim();
}

/** Medical form response as readable "question: answer" lines. */
function formQA(response: any, schema: any): Array<[string, string]> {
  if (!response || typeof response !== "object") return [];
  const els = formElements(schema);
  const seen = new Set<string>();
  const out: Array<[string, string]> = [];
  for (const el of els) {
    if (!(el.id in response)) continue;
    seen.add(el.id);
    out.push([(el.label || el.text || "Question").trim(), answerText(response[el.id])]);
  }
  for (const [k, v] of Object.entries(response)) if (!seen.has(k)) out.push([k, answerText(v)]);
  return out;
}

function fmtWhen(d?: string | null) {
  if (!d) return "";
  try { return new Date(d).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }); } catch { return String(d); }
}

function consentText(t: any): string {
  if (!t) return "";
  const parts: string[] = [];
  if (t.summary) parts.push(String(t.summary));
  for (const sec of (Array.isArray(t.sections) ? t.sections : [])) {
    parts.push(`\n${sec.title ?? ""}`.trimEnd());
    if (sec.body) parts.push(String(sec.body));
    for (const b of sec.bullets ?? []) parts.push(`  • ${b}`);
  }
  if (!parts.length && t.body_markdown) parts.push(String(t.body_markdown));
  return parts.join("\n");
}

function medicalHistoryText(data: any): string {
  if (!data || typeof data !== "object") return String(data ?? "");
  const lines: string[] = [];
  const walk = (obj: any, prefix: string) => {
    for (const [k, v] of Object.entries(obj)) {
      const label = `${prefix}${k.replace(/_/g, " ")}`;
      if (v && typeof v === "object" && !Array.isArray(v) && !("dataUrl" in (v as any))) walk(v, `${label} › `);
      else lines.push(`${label}: ${answerText(v)}`);
    }
  };
  walk(data, "");
  return lines.join("\n");
}

const RULE = "==================================================";

export function ClinicDataExportCard() {
  const fetchExport = useServerFn(getClinicExport);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [ready, setReady] = useState<{ blob: Blob; name: string } | null>(null);

  async function build() {
    setBusy(true);
    setReady(null);
    try {
      setProgress("Gathering your records…");
      const d = await fetchExport();
      const zip = new JSZip();
      const byId = (rows: Row[]) => new Map(rows.map((r) => [r.id, r]));
      const clients = byId(d.clients);
      const treatments = byId(d.treatments);
      const practitioners = byId(d.practitioners);
      const locations = byId(d.locations);
      const clientName = (id: string) => clients.get(id)?.full_name ?? "";

      // Unique folder per patient
      const folders = new Map<string, string>();
      const used = new Set<string>();
      for (const c of d.clients) {
        let base = safeName(c.full_name);
        let name = base;
        for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} (${n})`;
        used.add(name.toLowerCase());
        folders.set(c.id, `Patients/${name}`);
      }

      zip.file("patients.csv", toCsv(d.clients, ["full_name", "email", "phone", "dob", "gender", "address_line1", "address_line2", "city", "county", "postcode", "country", "group_name", "has_allergies", "allergies", "notes", "gp_name", "gp_address", "emergency_contact_name", "emergency_contact_phone", "marketing_opt_in", "archived", "created_at"]));
      zip.file("appointments.csv", toCsv(
        d.appointments.map((a) => ({
          ...a,
          treatment: a.treatment_name_snapshot ?? treatments.get(a.treatment_id)?.name ?? "",
          practitioner: practitioners.get(a.practitioner_id)?.name ?? "",
          location: locations.get(a.location_id)?.name ?? "",
          total: money(a.total_amount),
          paid: money(a.amount_paid_cents),
          refunded: money(a.amount_refunded_cents),
        })),
        ["scheduled_date", "start_time", "end_time", "patient_name", "patient_email", "patient_phone", "treatment", "practitioner", "location", "status", "payment_status", "payment_method", "total", "paid", "refunded", "deposit_paid_at", "notes", "practitioner_notes", "created_at"],
      ));
      zip.file("treatments.csv", toCsv(
        d.treatments.map((t) => ({ ...t, price_gbp: money(t.price) })),
        ["name", "description", "duration", "price_gbp", "active", "is_consultation", "created_at"],
      ));
      zip.file("clinical-notes.csv", toCsv(
        d.notes.map((n) => ({ ...n, patient: clientName(n.client_id), has_face_map: n.face_map ? "yes" : "no" })),
        ["patient", "created_at", "updated_at", "body", "visible_to_patient", "has_face_map"],
      ));
      const consentTpl = byId(d.consentTemplates ?? []);
      const formTpl = byId(d.formTemplates ?? []);
      zip.file("consents.csv", toCsv(
        d.consents.map((c) => ({ ...c, patient: clientName(c.client_id), form: consentTpl.get(c.consent_template_id)?.name ?? "" })),
        ["patient", "form", "status", "signature_name", "signed_at", "created_at"],
      ));
      zip.file("medical-forms.csv", toCsv(
        d.forms.map((f) => ({
          ...f,
          patient: clientName(f.client_id),
          form: formTpl.get(f.template_id)?.name ?? "",
          answers: formQA(f.response, formTpl.get(f.template_id)?.schema).map(([q, a]) => `${q}: ${a}`).join("\n"),
        })),
        ["patient", "form", "status", "submitted_at", "answers", "created_at"],
      ));
      zip.file("medications.csv", toCsv(d.medications.map((m) => ({ ...m, patient: clientName(m.client_id) })), ["patient", "drug", "dose", "route", "frequency", "prescriber", "started_on", "stopped_on", "is_current", "notes"]));
      zip.file("prescriptions.csv", toCsv(d.prescriptions.map((p) => ({ ...p, patient: clientName(p.client_id) })), ["patient", "product", "strength", "dose", "form", "quantity", "route", "directions", "prescriber_name", "prescribed_on", "notes"]));

      // Per-patient notes, face maps and medical history
      const faceBg = await toDataUrl(realisticFace);
      for (const c of d.clients) {
        const dir = folders.get(c.id)!;
        const notes = d.notes.filter((n) => n.client_id === c.id);
        if (notes.length) {
          zip.file(`${dir}/notes.txt`, notes.map((n) => `${n.created_at}${n.visible_to_patient ? " (shared with patient)" : ""}\n${n.body ?? ""}`).join("\n\n----------\n\n"));
          const maps = notes.filter((n) => hasMarks(n.face_map));
          if (maps.length) {
            const items = [];
            for (const [i, n] of maps.entries()) {
              const fm = n.face_map;
              let bg: string | null = null;
              if (fm?.bg === "upload" && fm?.bgUrl) bg = await toDataUrl(fm.bgUrl);
              else if (fm?.bg !== "diagram") bg = faceBg;
              const svg = faceMapSvg(fm, bg);
              zip.file(`${dir}/treatment-diagrams/${String(n.created_at).slice(0, 10)}-${i + 1}.svg`, svg);
              items.push({ date: n.created_at, note: n.body, svg, map: fm });
            }
            zip.file(`${dir}/treatment-diagrams.html`, faceMapsHtml(c.full_name ?? "Patient", items));
          }
        }
        if (c.medical_form_data) zip.file(`${dir}/medical-history.txt`, medicalHistoryText(c.medical_form_data));
        const forms = d.forms.filter((f) => f.client_id === c.id && f.response);
        if (forms.length) {
          zip.file(`${dir}/medical-forms.txt`, forms.map((f) => {
            const tpl = formTpl.get(f.template_id);
            const qa = formQA(f.response, tpl?.schema).map(([q, a], i) => `${i + 1}. ${q}\n   ${a.replace(/\n/g, "\n   ")}`).join("\n\n");
            return `${RULE}\nForm: ${tpl?.name ?? "Medical form"}\nSubmitted: ${fmtWhen(f.submitted_at ?? f.created_at)}\n${RULE}\n\n${qa}`;
          }).join("\n\n\n"));
        }
        const consents = d.consents.filter((x) => x.client_id === c.id);
        if (consents.length) {
          zip.file(`${dir}/consents.txt`, consents.map((x) => {
            const tpl = consentTpl.get(x.consent_template_id);
            const signed = x.signed_at ? `Signed by ${x.signature_name || "patient"} on ${fmtWhen(x.signed_at)}` : `Not signed (status: ${x.status})`;
            return `${RULE}\nConsent: ${tpl?.name ?? "Consent form"}\n${signed}\n${RULE}\n\n${consentText(tpl)}`;
          }).join("\n\n\n"));
        }
      }

      // Photos and documents
      const files = d.files.filter((f) => f.download_url);
      let done = 0;
      let failed = 0;
      const names = new Set<string>();
      const queue = [...files];
      async function worker() {
        for (let f = queue.shift(); f; f = queue.shift()) {
          try {
            const res = await fetch(f.download_url);
            if (!res.ok) throw new Error(String(res.status));
            const blob = await res.blob();
            const dir = folders.get(f.client_id) ?? "Patients/Unlinked";
            const sub = f.kind === "photo" ? "photos" : "documents";
            const ext = (f.filename?.match(/\.[a-z0-9]+$/i)?.[0] ?? (f.kind === "pdf" ? ".pdf" : ".jpg")).toLowerCase();
            const stem = safeName((f.filename ?? "").replace(/\.[a-z0-9]+$/i, "") || f.created_at.slice(0, 10));
            let path = `${dir}/${sub}/${stem}${ext}`;
            for (let n = 2; names.has(path); n++) path = `${dir}/${sub}/${stem}-${n}${ext}`;
            names.add(path);
            zip.file(path, blob);
          } catch {
            failed++;
          }
          done++;
          setProgress(`Downloading photos ${done} of ${files.length}…`);
        }
      }
      await Promise.all(Array.from({ length: 6 }, worker));

      setProgress("Creating your file…");
      const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
      const name = `clinic-data-export-${new Date().toISOString().slice(0, 10)}.zip`;
      setReady({ blob, name });
      if (failed) toast.warning(`${failed} photo${failed === 1 ? "" : "s"} could not be included.`);
      else toast.success("Your export is ready to download.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed. Please try again.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Export</CardTitle>
        <CardDescription>
          Download everything for your clinic in one ZIP file: patients, appointments, treatments, clinical notes,
          consents, medical forms, treatment diagrams and all patient photos, organised into a folder per patient.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <Button onClick={build} disabled={busy} variant="outline">
          <Archive className="mr-2 h-4 w-4" />
          {busy ? "Preparing…" : ready ? "Prepare again" : "Prepare full export"}
        </Button>
        {ready && (
          <Button onClick={() => downloadBlob(ready.blob, ready.name)}>
            <Download className="mr-2 h-4 w-4" />
            Download ZIP ({(ready.blob.size / 1024 / 1024).toFixed(1)} MB)
          </Button>
        )}
        {progress && <p className="text-sm text-muted-foreground">{progress}</p>}
      </CardContent>
    </Card>
  );
}
