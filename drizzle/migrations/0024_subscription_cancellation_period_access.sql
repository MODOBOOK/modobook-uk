CREATE OR REPLACE FUNCTION public.practitioner_billing_status(_profile_id uuid)
RETURNS TABLE(state text, has_access boolean, days_left integer, deadline timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE ps public.practitioner_subscriptions%ROWTYPE; p_created timestamptz; grace_end timestamptz;
BEGIN
  SELECT * INTO ps FROM public.practitioner_subscriptions WHERE profile_id = _profile_id LIMIT 1;
  IF ps.id IS NULL THEN
    SELECT created_at INTO p_created FROM public.profiles WHERE id = _profile_id;
    IF p_created IS NULL THEN RETURN QUERY SELECT 'blocked'::text, false, 0, NULL::timestamptz; RETURN; END IF;
    grace_end := p_created + interval '30 days';
    IF grace_end > now() THEN
      RETURN QUERY SELECT 'welcome'::text, true, GREATEST(0, EXTRACT(DAY FROM (grace_end - now()))::int), grace_end;
    ELSE RETURN QUERY SELECT 'blocked'::text, false, 0, grace_end;
    END IF; RETURN;
  END IF;
  IF ps.suspended_at IS NOT NULL THEN RETURN QUERY SELECT 'suspended'::text, false, 0, ps.suspended_at; RETURN; END IF;
  IF ps.comped THEN RETURN QUERY SELECT 'comped'::text, true, NULL::int, NULL::timestamptz; RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.platform_invoices i WHERE i.profile_id = _profile_id AND i.payment_failed_at IS NOT NULL AND i.amount_remaining_cents > 0 AND i.status <> 'paid')
    OR ps.status IN ('past_due','unpaid','incomplete','incomplete_expired') THEN
    RETURN QUERY SELECT 'blocked'::text, false, 0, NULL::timestamptz; RETURN;
  END IF;
  -- Cancellation does not forfeit paid time, and delayed events do not extend it.
  IF ps.status = 'canceled' OR (ps.status IN ('active','trialing') AND ps.cancel_at_period_end) THEN
    IF ps.current_period_end > now() THEN
      RETURN QUERY SELECT 'active'::text, true, GREATEST(0, EXTRACT(DAY FROM (ps.current_period_end - now()))::int), ps.current_period_end;
    ELSE RETURN QUERY SELECT 'blocked'::text, false, 0, ps.current_period_end;
    END IF; RETURN;
  END IF;
  IF ps.status = 'active' THEN
    RETURN QUERY SELECT 'active'::text, true, CASE WHEN ps.current_period_end IS NOT NULL THEN GREATEST(0, EXTRACT(DAY FROM (ps.current_period_end - now()))::int) ELSE NULL END, ps.current_period_end; RETURN;
  END IF;
  IF ps.trial_end IS NOT NULL AND ps.trial_end > now() THEN
    RETURN QUERY SELECT 'trial'::text, true, GREATEST(0, EXTRACT(DAY FROM (ps.trial_end - now()))::int), ps.trial_end; RETURN;
  END IF;
  IF ps.status = 'trialing' AND ps.trial_end IS NULL THEN RETURN QUERY SELECT 'trial'::text, true, NULL::int, NULL::timestamptz; RETURN; END IF;
  IF ps.trial_end IS NOT NULL AND ps.trial_end <= now() THEN RETURN QUERY SELECT 'blocked'::text, false, 0, ps.trial_end; RETURN; END IF;
  RETURN QUERY SELECT 'blocked'::text, false, 0, NULL::timestamptz;
END;
$$;
REVOKE ALL ON FUNCTION public.practitioner_billing_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.practitioner_billing_status(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.public_booking_payment_access(_profile_id uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE ps public.practitioner_subscriptions%ROWTYPE; failed_at timestamptz;
BEGIN
  SELECT * INTO ps FROM public.practitioner_subscriptions WHERE profile_id = _profile_id LIMIT 1;
  IF ps.suspended_at IS NOT NULL THEN RETURN false; END IF;
  IF ps.comped THEN RETURN true; END IF;
  IF ps.status = 'canceled' OR (ps.status IN ('active','trialing') AND ps.cancel_at_period_end) THEN
    IF ps.current_period_end IS NULL OR now() >= ps.current_period_end THEN RETURN false; END IF;
  END IF;
  SELECT min(i.payment_failed_at) INTO failed_at FROM public.platform_invoices i
    WHERE i.profile_id = _profile_id AND i.payment_failed_at IS NOT NULL AND i.amount_remaining_cents > 0 AND i.status <> 'paid';
  IF failed_at IS NULL AND ps.status IN ('past_due','unpaid','incomplete','incomplete_expired') THEN
    failed_at := ps.current_period_end;
    IF failed_at IS NULL THEN RETURN false; END IF;
  END IF;
  RETURN failed_at IS NULL OR now() < failed_at + interval '3 days';
END;
$$;
REVOKE ALL ON FUNCTION public.public_booking_payment_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_booking_payment_access(uuid) TO anon, authenticated, service_role;