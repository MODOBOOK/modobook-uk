CREATE TABLE public.sms_blast_tests (
  blast_id uuid PRIMARY KEY,
  practitioner_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'sending',
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sms_blast_tests TO authenticated;
GRANT ALL ON public.sms_blast_tests TO service_role;
ALTER TABLE public.sms_blast_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clinic team can view their SMS tests" ON public.sms_blast_tests FOR SELECT TO authenticated
USING (
  practitioner_id IN (SELECT id FROM public.profiles WHERE user_id = (SELECT auth.uid()))
  OR practitioner_id IN (SELECT profile_id FROM public.staff_members WHERE user_id = (SELECT auth.uid()) AND status = 'active')
);
CREATE INDEX sms_blast_tests_practitioner_idx ON public.sms_blast_tests (practitioner_id, created_at DESC);
CREATE OR REPLACE FUNCTION public.claim_sms_blast_test(p_blast_id uuid, p_practitioner_id uuid)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE claimed uuid;
BEGIN
  INSERT INTO public.sms_blast_tests (blast_id, practitioner_id)
  SELECT id, practitioner_id FROM public.sms_blasts
  WHERE id = p_blast_id AND practitioner_id = p_practitioner_id AND status IN ('draft', 'awaiting_payment')
  ON CONFLICT (blast_id) DO NOTHING
  RETURNING blast_id INTO claimed;
  RETURN claimed IS NOT NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_sms_blast_test(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_sms_blast_test(uuid, uuid) TO service_role;