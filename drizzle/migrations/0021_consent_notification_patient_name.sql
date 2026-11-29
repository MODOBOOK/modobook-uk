CREATE OR REPLACE FUNCTION public.notify_consent_signed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_name text;
BEGIN
  IF NEW.status = 'signed' AND COALESCE(OLD.status::text, '') <> 'signed' THEN
    SELECT NULLIF(btrim(patient_name), '') INTO v_name
    FROM public.appointments
    WHERE id = NEW.appointment_id AND profile_id = NEW.profile_id;

    IF v_name IS NULL AND NEW.client_id IS NOT NULL THEN
      SELECT NULLIF(btrim(full_name), '') INTO v_name
      FROM public.clinic_clients
      WHERE id = NEW.client_id AND profile_id = NEW.profile_id;
    END IF;

    v_name := COALESCE(v_name, NULLIF(btrim(NEW.signature_name), ''), 'A patient');
    PERFORM public.create_notification(
      NEW.profile_id, 'consent', 'Consent signed',
      v_name || ' just signed a consent form.',
      '✍️', '/dashboard/patients', NEW.id, 'consent'
    );
  END IF;
  RETURN NEW;
END;
$$;