CREATE OR REPLACE FUNCTION public.validate_discount_code(p_slug text, p_code text, p_treatment_ids uuid[], p_appointment_date date)
 RETURNS TABLE(id uuid, code text, label text, kind text, amount numeric, applies_to_treatment_ids uuid[])
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_pid uuid; v_now timestamptz := now();
  v_dow integer := EXTRACT(DOW FROM coalesce(p_appointment_date::timestamp, (now() AT TIME ZONE 'Europe/London')))::int;
BEGIN
  SELECT p.id INTO v_pid FROM public.profiles p WHERE p.slug = p_slug AND p.active = true;
  IF v_pid IS NULL THEN RETURN; END IF;
  RETURN QUERY
    SELECT dc.id, dc.code, dc.label, dc.kind, dc.amount,
      CASE WHEN coalesce(array_length(dc.treatment_ids,1),0) = 0
        THEN p_treatment_ids
        ELSE ARRAY(SELECT unnest(p_treatment_ids) INTERSECT SELECT unnest(dc.treatment_ids))
      END
    FROM public.discount_codes dc
    WHERE dc.profile_id = v_pid
      AND dc.active = true
      AND lower(dc.code) = lower(p_code)
      AND (dc.starts_at IS NULL OR dc.starts_at <= v_now)
      AND (dc.ends_at IS NULL OR dc.ends_at >= v_now)
      AND (dc.max_uses IS NULL OR dc.uses_count < dc.max_uses)
      AND (dc.days_of_week IS NULL OR coalesce(array_length(dc.days_of_week,1),0) = 0 OR v_dow = ANY(dc.days_of_week))
      AND (dc.appointment_starts_on IS NULL OR (p_appointment_date IS NOT NULL AND p_appointment_date >= dc.appointment_starts_on))
      AND (dc.appointment_ends_on IS NULL OR (p_appointment_date IS NOT NULL AND p_appointment_date <= dc.appointment_ends_on));
END;
$function$;