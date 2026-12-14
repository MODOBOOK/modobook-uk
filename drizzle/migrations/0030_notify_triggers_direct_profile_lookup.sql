CREATE OR REPLACE FUNCTION public.notify_new_clinic_visit()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_prescriber_profile uuid; v_when text;
BEGIN
  v_when := to_char(NEW.visit_date, 'DD Mon') || ' at ' || to_char(NEW.start_time, 'HH24:MI');
  IF COALESCE(NEW.created_by,'') = 'practitioner' THEN
    SELECT id INTO v_prescriber_profile FROM public.profiles WHERE user_id = NEW.prescriber_user_id LIMIT 1;
    IF v_prescriber_profile IS NOT NULL THEN
      PERFORM public.create_notification(v_prescriber_profile, 'clinic_visit_request', 'New clinic visit request',
        'A practitioner requested you visit on ' || v_when, '🏥', '/hub/visits', NEW.id, 'clinic_visit');
    END IF;
  ELSE
    PERFORM public.create_notification(NEW.practitioner_profile_id, 'clinic_visit', 'Prescriber visit scheduled',
      'Your prescriber scheduled a visit on ' || v_when, '🏥', '/dashboard/bookings', NEW.id, 'clinic_visit');
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.notify_new_referral()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_profile uuid; v_title text; v_emoji text; v_type text; v_link text;
BEGIN
  IF NEW.prescriber_user_id IS NULL THEN RETURN NEW; END IF;
  SELECT id INTO v_profile FROM public.profiles WHERE user_id = NEW.prescriber_user_id LIMIT 1;
  IF v_profile IS NULL THEN RETURN NEW; END IF;
  IF COALESCE(NEW.routing,'') = 'prescriber' THEN
    v_type := 'prescription_request'; v_emoji := '💊'; v_title := 'New prescription request'; v_link := '/hub/referrals';
  ELSE
    v_type := 'referral'; v_emoji := '📨'; v_title := 'New referral'; v_link := '/hub/referrals';
  END IF;
  PERFORM public.create_notification(v_profile, v_type, v_title,
    COALESCE(NEW.patient_name, NEW.patient_email, 'A patient') || ' — needs your review',
    v_emoji, v_link, NEW.id, 'referral');
  RETURN NEW;
END; $function$;