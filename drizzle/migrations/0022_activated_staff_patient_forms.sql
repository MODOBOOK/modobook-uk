CREATE OR REPLACE FUNCTION public.list_consents_for_client(p_client_id uuid)
RETURNS TABLE(id uuid, token text, status text, signed_at timestamptz, signature_name text, created_at timestamptz, appointment_id uuid, template_id uuid, template_name text)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $function$
  SELECT * FROM (
    WITH client AS (
      SELECT cc.* FROM public.clinic_clients cc
      WHERE cc.id = p_client_id AND public.is_clinic_member(cc.profile_id)
    )
    SELECT DISTINCT ON (ac.id)
      ac.id, ac.token, ac.status, ac.signed_at, ac.signature_name, ac.created_at,
      ac.appointment_id, ac.consent_template_id AS template_id, ct.name AS template_name
    FROM public.appointment_consents ac
    JOIN public.consent_templates ct ON ct.id = ac.consent_template_id
    JOIN client c ON c.profile_id = ac.profile_id
    LEFT JOIN public.appointments a ON a.id = ac.appointment_id
    WHERE ac.client_id = c.id OR (
      ac.client_id IS NULL AND a.id IS NOT NULL AND a.profile_id = c.profile_id AND (
        (c.email IS NOT NULL AND a.patient_email IS NOT NULL AND lower(c.email) = lower(a.patient_email))
        OR (a.patient_name IS NOT NULL AND lower(c.full_name) = lower(a.patient_name)
          AND (c.email IS NULL OR a.patient_email IS NULL OR lower(c.email) = lower(a.patient_email)))
      )
    )
    ORDER BY ac.id, ac.created_at DESC
  ) matched ORDER BY created_at DESC;
$function$;

CREATE OR REPLACE FUNCTION public.send_consent_to_client(p_client_id uuid, p_template_id uuid)
RETURNS TABLE(id uuid, token text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_profile_id uuid;
  v_new_id uuid;
  v_token text;
BEGIN
  SELECT cc.profile_id INTO v_profile_id FROM public.clinic_clients cc WHERE cc.id = p_client_id;
  IF v_profile_id IS NULL THEN RAISE EXCEPTION 'Client not found'; END IF;
  IF NOT public.is_clinic_member(v_profile_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  PERFORM 1 FROM public.consent_templates ct WHERE ct.id = p_template_id
    AND (ct.is_system = true OR ct.profile_id = v_profile_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Template not accessible'; END IF;
  INSERT INTO public.appointment_consents (profile_id, consent_template_id, client_id, status)
  VALUES (v_profile_id, p_template_id, p_client_id, 'pending')
  RETURNING appointment_consents.id, appointment_consents.token INTO v_new_id, v_token;
  RETURN QUERY SELECT v_new_id, v_token;
END;
$function$;

CREATE OR REPLACE FUNCTION public.send_medical_form_to_client(p_client_id uuid, p_template_id uuid, p_email text, p_phone text)
RETURNS TABLE(id uuid, token text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_profile uuid;
  v_id uuid;
  v_token text;
BEGIN
  SELECT profile_id INTO v_profile FROM public.clinic_clients WHERE clinic_clients.id = p_client_id;
  IF v_profile IS NULL OR NOT public.is_clinic_member(v_profile) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  INSERT INTO public.appointment_medical_forms (
    appointment_id, template_id, profile_id, client_id, recipient_email, recipient_phone
  ) VALUES (NULL, p_template_id, v_profile, p_client_id, p_email, p_phone)
  RETURNING appointment_medical_forms.id, appointment_medical_forms.token INTO v_id, v_token;
  id := v_id; token := v_token; RETURN NEXT;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.list_consents_for_client(uuid), public.send_consent_to_client(uuid, uuid), public.send_medical_form_to_client(uuid, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_consents_for_client(uuid), public.send_consent_to_client(uuid, uuid), public.send_medical_form_to_client(uuid, uuid, text, text) TO authenticated, service_role;
