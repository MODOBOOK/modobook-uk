CREATE OR REPLACE FUNCTION public.claim_appointments_by_email(p_slug text, p_email text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_profile uuid;
  v_email text := lower(trim(p_email));
  v_user_email text;
  v_count integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT lower(email) INTO v_user_email FROM auth.users WHERE id = auth.uid() AND email_confirmed_at IS NOT NULL;
  IF v_user_email IS NULL THEN RAISE EXCEPTION 'Please confirm your email address first'; END IF;
  IF v_email IS NULL OR v_email = '' THEN v_email := v_user_email; END IF;
  IF v_email <> v_user_email THEN RAISE EXCEPTION 'You can only link bookings made with your own email address'; END IF;

  SELECT id INTO v_profile FROM public.profiles WHERE slug = p_slug AND active = true;
  IF v_profile IS NULL THEN RAISE EXCEPTION 'Practitioner not found'; END IF;

  INSERT INTO public.patient_accounts (user_id, profile_id, email)
  VALUES (auth.uid(), v_profile, v_user_email)
  ON CONFLICT (user_id, profile_id) DO NOTHING;

  UPDATE public.appointments
     SET patient_user_id = auth.uid()
   WHERE profile_id = v_profile
     AND lower(patient_email) = v_user_email
     AND (patient_user_id IS NULL OR patient_user_id <> auth.uid());
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_appointments_by_email(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_appointments_by_email(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.award_appointment_points()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  v_user uuid; v_clinic uuid; v_enabled boolean; v_rate numeric; v_amount numeric;
  v_points integer; v_awarded integer; v_list_price numeric;
BEGIN
  IF COALESCE(NEW.is_demo, false) THEN RETURN NEW; END IF;
  SELECT user_id INTO v_clinic FROM public.profiles WHERE id = NEW.profile_id;
  IF v_clinic IS NULL THEN RETURN NEW; END IF;
  SELECT COALESCE(earn_on_spend_enabled, false), COALESCE(points_per_pound_earn, 0)
    INTO v_enabled, v_rate FROM public.clinic_referral_settings WHERE clinic_profile_id = v_clinic;
  IF NOT COALESCE(v_enabled, false) OR COALESCE(v_rate, 0) <= 0 THEN RETURN NEW; END IF;

  v_user := NEW.patient_user_id;
  IF v_user IS NULL AND NEW.patient_email IS NOT NULL THEN
    SELECT user_id INTO v_user FROM public.patient_accounts
    WHERE profile_id = NEW.profile_id AND lower(email) = lower(NEW.patient_email) LIMIT 1;
  END IF;
  IF v_user IS NULL THEN RETURN NEW; END IF;

  SELECT COALESCE(SUM(delta), 0) INTO v_awarded FROM public.patient_points_ledger
  WHERE ref_type = 'appointment' AND ref_id = NEW.id;

  IF NEW.status IN ('cancelled', 'no_show') THEN
    IF v_awarded > 0 THEN
      INSERT INTO public.patient_points_ledger (patient_user_id, clinic_profile_id, delta, reason, ref_type, ref_id, note)
      VALUES (v_user, v_clinic, -v_awarded, 'booking_reversed', 'appointment', NEW.id, 'Points removed — appointment ' || NEW.status);
    END IF;
    RETURN NEW;
  END IF;

  v_amount := COALESCE(NEW.total_amount, 0);
  -- Totals written directly by visitors or patients are not trusted beyond the listed treatment price.
  IF COALESCE(auth.role(), '') IN ('anon', 'authenticated') AND NOT public.is_clinic_member(NEW.profile_id) THEN
    SELECT price INTO v_list_price FROM public.treatments WHERE id = NEW.treatment_id;
    v_amount := LEAST(v_amount, COALESCE(v_list_price, 0));
  END IF;
  v_points := FLOOR(v_amount * v_rate)::int;
  IF v_points <= 0 THEN RETURN NEW; END IF;

  IF v_awarded < v_points THEN
    INSERT INTO public.patient_points_ledger (patient_user_id, clinic_profile_id, delta, reason, ref_type, ref_id, note)
    VALUES (v_user, v_clinic, v_points - v_awarded, 'booking_earned', 'appointment', NEW.id, 'Points earned on booking');
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_appointment_consents(p_appointment_id uuid, p_template_ids uuid[])
RETURNS TABLE(token text, consent_template_id uuid) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  v_profile uuid; v_email text; v_created timestamptz;
BEGIN
  SELECT a.profile_id, lower(NULLIF(trim(COALESCE(a.patient_email, '')), '')), a.created_at
    INTO v_profile, v_email, v_created
  FROM public.appointments a WHERE a.id = p_appointment_id;
  IF v_profile IS NULL THEN RAISE EXCEPTION 'Appointment not found'; END IF;
  IF NOT public.is_active_profile(v_profile) THEN RAISE EXCEPTION 'Profile not active'; END IF;
  -- Outside the clinic, consent links can only be created right after the booking is made.
  IF NOT (COALESCE(auth.role(), '') = 'service_role' OR public.is_clinic_member(v_profile))
     AND v_created < now() - interval '30 minutes' THEN
    RAISE EXCEPTION 'Not permitted';
  END IF;

  RETURN QUERY
  INSERT INTO public.appointment_consents (appointment_id, consent_template_id, profile_id)
  SELECT DISTINCT p_appointment_id, t, v_profile
  FROM unnest(p_template_ids) AS t
  WHERE EXISTS (
      SELECT 1 FROM public.treatment_consents tc
      JOIN public.treatments tr ON tr.id = tc.treatment_id
      WHERE tc.consent_template_id = t AND tr.profile_id = v_profile
    )
    AND NOT EXISTS (
    SELECT 1 FROM public.appointment_consents ex
    WHERE ex.profile_id = v_profile
      AND ex.consent_template_id = t
      AND (
        ex.appointment_id = p_appointment_id
        OR (
          v_email IS NOT NULL AND ex.signed_at IS NULL
          AND ex.created_at > now() - interval '24 hours'
          AND EXISTS (SELECT 1 FROM public.appointments a2 WHERE a2.id = ex.appointment_id
                      AND lower(NULLIF(trim(COALESCE(a2.patient_email, '')), '')) = v_email)
        )
      )
  )
  RETURNING appointment_consents.token, appointment_consents.consent_template_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public._profile_id_for_user(p_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT id FROM public.profiles
  WHERE user_id = p_user_id
    AND (COALESCE(auth.role(), '') NOT IN ('anon', 'authenticated') OR p_user_id = auth.uid())
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public._user_id_for_profile(p_profile_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT user_id FROM public.profiles
  WHERE id = p_profile_id
    AND (COALESCE(auth.role(), '') NOT IN ('anon', 'authenticated') OR user_id = auth.uid())
  LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION public._profile_id_for_user(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public._user_id_for_profile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._profile_id_for_user(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._user_id_for_profile(uuid) TO authenticated, service_role;