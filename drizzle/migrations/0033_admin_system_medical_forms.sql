CREATE POLICY "Admins insert system medical templates"
  ON public.medical_form_templates FOR INSERT TO authenticated
  WITH CHECK (
    is_system = true AND profile_id IS NULL
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE POLICY "Admins update system medical templates"
  ON public.medical_form_templates FOR UPDATE TO authenticated
  USING (
    is_system = true AND profile_id IS NULL
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  )
  WITH CHECK (
    is_system = true AND profile_id IS NULL
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE POLICY "Admins delete system medical templates"
  ON public.medical_form_templates FOR DELETE TO authenticated
  USING (
    is_system = true AND profile_id IS NULL
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE OR REPLACE FUNCTION public.prevent_used_system_medical_form_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.is_system AND (
    EXISTS (SELECT 1 FROM public.appointment_medical_forms WHERE template_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.treatment_medical_forms WHERE template_id = OLD.id)
  ) THEN
    RAISE EXCEPTION 'This system form is in use and cannot be deleted';
  END IF;
  RETURN OLD;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.prevent_used_system_medical_form_delete() FROM public, anon, authenticated;

CREATE TRIGGER prevent_used_system_medical_form_delete
  BEFORE DELETE ON public.medical_form_templates
  FOR EACH ROW EXECUTE FUNCTION public.prevent_used_system_medical_form_delete();