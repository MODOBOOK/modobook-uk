import { templatesForScope, type NoteTemplate } from "./note-templates";

export function visibleNoteTemplates(
  saved: Array<{ id: string; title: string; body: string; category: string }>,
  scope: NonNullable<NoteTemplate["scope"]>[number],
  showSystemTemplates: boolean,
): NoteTemplate[] {
  return [
    ...saved.map((t) => ({ id: t.id, label: t.title, body: t.body, category: `My Templates — ${t.category}` })),
    ...(showSystemTemplates ? templatesForScope(scope) : []),
  ];
}