import { z } from "zod";

export const clinicalNoteTemplateSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Enter a template title").max(120),
  category: z.string().trim().min(1, "Enter a category").max(80),
  body: z.string().trim().min(1, "Enter the note wording").max(20000),
});
export type ClinicalNoteTemplateInput = z.infer<typeof clinicalNoteTemplateSchema>;
