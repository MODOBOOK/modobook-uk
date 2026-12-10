import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { listClinicalNoteTemplates, saveClinicalNoteTemplate, deleteClinicalNoteTemplate, getClinicalNoteTemplateSettings, saveClinicalNoteTemplateSettings } from "@/lib/clinical-note-templates.functions";
import { clinicalNoteTemplateSchema, type ClinicalNoteTemplateInput } from "@/lib/clinical-note-template-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

export function ClinicalNoteTemplatesPanel({ profileId, canManage }: { profileId: string; canManage: boolean }) {
  const list = useServerFn(listClinicalNoteTemplates);
  const save = useServerFn(saveClinicalNoteTemplate);
  const remove = useServerFn(deleteClinicalNoteTemplate);
  const getSettings = useServerFn(getClinicalNoteTemplateSettings);
  const saveSettings = useServerFn(saveClinicalNoteTemplateSettings);
  const queryClient = useQueryClient();
  const settingsKey = ["clinical-note-template-settings", profileId];
  const { data: settings } = useSuspenseQuery({ queryKey: settingsKey, queryFn: () => getSettings({ data: { profileId } }) });
  const settingsMutation = useMutation({ mutationFn: saveSettings, onSuccess: async (data) => { queryClient.setQueryData(settingsKey, data); await queryClient.invalidateQueries({ queryKey: settingsKey }); toast.success("Template setting saved"); }, onError: () => toast.error("Could not save the template setting. Please try again.") });
  const { data: templates } = useSuspenseQuery({ queryKey: ["clinical-note-templates", profileId], queryFn: () => list({ data: { profileId } }) });
  const [draft, setDraft] = useState<ClinicalNoteTemplateInput | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; title: string } | null>(null);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["clinical-note-templates", profileId] });
  const saveMutation = useMutation({ mutationFn: save, onSuccess: async () => { await invalidate(); setDraft(null); toast.success("Note template saved"); }, onError: () => toast.error("Could not save the template. Please try again.") });
  const deleteMutation = useMutation({ mutationFn: remove, onSuccess: async () => { await invalidate(); setDeleting(null); toast.success("Note template deleted"); }, onError: () => toast.error("Could not delete the template. Please try again.") });

  return <Card>
    <CardHeader>
      <CardTitle>Clinical note templates</CardTitle>
      <CardDescription>Save reusable wording for patient-profile notes and consultations. Manage templates here; inserted notes remain editable for each patient.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3">
        <div className="min-w-0"><Label htmlFor="show-system-note-templates">Show MODO system templates</Label><p className="mt-1 text-xs text-muted-foreground">Include MODO's ready-made templates in patient notes and consultations. Your own saved templates remain available when this is off.</p></div>
        <Switch id="show-system-note-templates" checked={settings.showSystemTemplates} disabled={!canManage || settingsMutation.isPending} onCheckedChange={(showSystemTemplates) => settingsMutation.mutate({ data: { showSystemTemplates } })} />
      </div>
      <p className="text-xs text-muted-foreground">Keep templates generic — do not include patient names or personal details. Review the wording before saving any patient's note.</p>
      {canManage ? <Button type="button" variant="outline" onClick={() => setDraft({ title: "", category: "General", body: "" })}>New note template</Button> : <p className="text-sm text-muted-foreground">The clinic owner manages these templates.</p>}
      {!templates.length && <p className="text-sm text-muted-foreground">No saved templates yet.</p>}
      {templates.map((template) => <div key={template.id} data-testid={`note-template-${template.id}`} className="space-y-2 rounded-lg border p-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div className="min-w-0"><h3 className="break-words font-medium">{template.title}</h3><p className="text-xs text-muted-foreground">{template.category}</p></div>
          {canManage && <div className="flex shrink-0 gap-1"><Button type="button" variant="ghost" size="sm" aria-label={`Edit ${template.title}`} onClick={() => setDraft(template)}>Edit</Button><Button type="button" variant="ghost" size="sm" aria-label={`Delete ${template.title}`} onClick={() => setDeleting(template)}>Delete</Button></div>}
        </div>
        <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{template.body}</p>
      </div>)}
      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open && !saveMutation.isPending) setDraft(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{draft?.id ? "Edit note template" : "New note template"}</DialogTitle><DialogDescription>Available in patient notes and consultation template pickers.</DialogDescription></DialogHeader>
          {draft && <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); const parsed = clinicalNoteTemplateSchema.safeParse(draft); if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the template"); return; } saveMutation.mutate({ data: parsed.data }); }}>
            <div className="space-y-1"><Label htmlFor="note-template-title">Template title</Label><Input id="note-template-title" required maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="note-template-category">Category</Label><Input id="note-template-category" required maxLength={80} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="note-template-body">Note wording</Label><Textarea id="note-template-body" required maxLength={20000} rows={8} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={saveMutation.isPending} onClick={() => setDraft(null)}>Cancel</Button><Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving…" : "Save template"}</Button></div>
          </form>}
        </DialogContent>
      </Dialog>
      <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleting(null); }}>
        <DialogContent><DialogHeader><DialogTitle>Delete note template?</DialogTitle><DialogDescription>Delete “{deleting?.title}”? Notes already saved to patient records will not change.</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={deleteMutation.isPending} onClick={() => setDeleting(null)}>Cancel</Button><Button type="button" variant="destructive" disabled={deleteMutation.isPending} onClick={() => { if (deleting) deleteMutation.mutate({ data: { id: deleting.id } }); }}>{deleteMutation.isPending ? "Deleting…" : "Delete template"}</Button></div></DialogContent>
      </Dialog>
    </CardContent>
  </Card>;
}
