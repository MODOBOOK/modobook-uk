import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import JSZip from "jszip";
import { Download, Archive } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getClinicExport } from "@/lib/clinic-export.functions";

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
      zip.file("consents.csv", toCsv(d.consents.map((c) => ({ ...c, patient: clientName(c.client_id) })), ["patient", "status", "signature_name", "signed_at", "created_at"]));
      zip.file("medical-forms.csv", toCsv(d.forms.map((f) => ({ ...f, patient: clientName(f.client_id) })), ["patient", "status", "submitted_at", "response", "created_at"]));
      zip.file("medications.csv", toCsv(d.medications.map((m) => ({ ...m, patient: clientName(m.client_id) })), ["patient", "drug", "dose", "route", "frequency", "prescriber", "started_on", "stopped_on", "is_current", "notes"]));
      zip.file("prescriptions.csv", toCsv(d.prescriptions.map((p) => ({ ...p, patient: clientName(p.client_id) })), ["patient", "product", "strength", "dose", "form", "quantity", "route", "directions", "prescriber_name", "prescribed_on", "notes"]));

      // Per-patient notes, face maps and medical history
      for (const c of d.clients) {
        const dir = folders.get(c.id)!;
        const notes = d.notes.filter((n) => n.client_id === c.id);
        if (notes.length) {
          zip.file(`${dir}/notes.txt`, notes.map((n) => `${n.created_at}${n.visible_to_patient ? " (shared with patient)" : ""}\n${n.body ?? ""}`).join("\n\n----------\n\n"));
          const maps = notes.filter((n) => n.face_map).map((n) => ({ date: n.created_at, note: n.body, face_map: n.face_map }));
          if (maps.length) zip.file(`${dir}/treatment-diagrams.json`, JSON.stringify(maps, null, 2));
        }
        if (c.medical_form_data) zip.file(`${dir}/medical-history.json`, JSON.stringify(c.medical_form_data, null, 2));
        const forms = d.forms.filter((f) => f.client_id === c.id && f.response);
        if (forms.length) zip.file(`${dir}/medical-forms.json`, JSON.stringify(forms.map((f) => ({ submitted_at: f.submitted_at, response: f.response })), null, 2));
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
          Only your clinic's records are included.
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
