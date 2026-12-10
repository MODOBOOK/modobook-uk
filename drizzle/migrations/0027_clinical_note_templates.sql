CREATE TABLE public.clinical_note_templates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
 category text NOT NULL DEFAULT 'General' CHECK (char_length(btrim(category)) BETWEEN 1 AND 80),
 body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 20000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX clinical_note_templates_profile_title_idx ON public.clinical_note_templates (profile_id, title);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clinical_note_templates TO authenticated;
GRANT ALL ON public.clinical_note_templates TO service_role;
ALTER TABLE public.clinical_note_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY clinical_note_templates_read ON public.clinical_note_templates FOR SELECT TO authenticated USING (public.is_clinic_member(profile_id));
CREATE POLICY clinical_note_templates_insert ON public.clinical_note_templates FOR INSERT TO authenticated WITH CHECK (public.is_clinic_owner(profile_id));
CREATE POLICY clinical_note_templates_update ON public.clinical_note_templates FOR UPDATE TO authenticated USING (public.is_clinic_owner(profile_id)) WITH CHECK (public.is_clinic_owner(profile_id));
CREATE POLICY clinical_note_templates_delete ON public.clinical_note_templates FOR DELETE TO authenticated USING (public.is_clinic_owner(profile_id));