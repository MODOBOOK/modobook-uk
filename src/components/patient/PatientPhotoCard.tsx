import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ExternalLink, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type Photo = { id: string; url: string; filename?: string | null; created_at?: string | null };

/** Shared touch-friendly controls for both patient photo galleries. */
export function PatientPhotoCard({ photo, onDelete, showDate = false }: {
  photo: Photo;
  onDelete: () => Promise<void>;
  showDate?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const name = photo.filename || "Patient photo";
  const date = photo.created_at ? new Date(photo.created_at).toLocaleDateString("en-GB") : null;
  const deletion = useMutation({
    mutationFn: onDelete,
    onSuccess: () => { setConfirmDelete(false); setOpen(false); toast.success("Photo deleted"); },
    onError: () => { toast.error("Could not delete this photo. Please try again."); },
  });

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-border bg-muted">
        <button type="button" aria-label={`Open photo: ${name}`} onClick={() => setOpen(true)} className="block aspect-square w-full focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[-2px]">
          <img src={photo.url} alt={name} className="h-full w-full object-cover" />
        </button>
        {showDate && date && <div className="bg-background/90 p-2 text-xs text-foreground">{date}</div>}
        <Button type="button" variant="secondary" aria-label={`Delete photo: ${name}`} onClick={() => setConfirmDelete(true)} className="h-11 w-full rounded-none px-1 text-xs">
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader className="min-w-0 pr-8">
            <DialogTitle className="break-words">{name}</DialogTitle>
            <DialogDescription>{date ? `Uploaded ${date}` : "Patient photo preview"}</DialogDescription>
          </DialogHeader>
          <img src={photo.url} alt={name} className="max-h-[65dvh] w-full object-contain" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild><a href={photo.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Open full size</a></Button>
            <Button variant="destructive" onClick={() => setConfirmDelete(true)}><Trash2 className="mr-2 h-4 w-4" />Delete photo</Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmDelete} onOpenChange={value => { if (!deletion.isPending) setConfirmDelete(value); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete photo?</DialogTitle>
            <DialogDescription>This will remove {name} from the patient's photos. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={deletion.isPending} onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="destructive" disabled={deletion.isPending} onClick={() => deletion.mutate()}>{deletion.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete photo</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}