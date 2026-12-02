ALTER TABLE public.platform_invoices ADD COLUMN payment_failed_at timestamptz;
COMMENT ON COLUMN public.platform_invoices.payment_failed_at IS 'First failed collection for this invoice; retries never reset public booking grace.';
UPDATE public.platform_invoices SET payment_failed_at = created_at
WHERE attempt_count > 0 AND amount_remaining_cents > 0 AND status IN ('open','uncollectible','past_due');

CREATE OR REPLACE FUNCTION public.track_platform_invoice_failure() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'paid' OR NEW.amount_remaining_cents = 0 THEN
    NEW.payment_failed_at := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.payment_failed_at := COALESCE(OLD.payment_failed_at, NEW.payment_failed_at,
      CASE WHEN NEW.last_payment_error IS NOT NULL THEN now() END);
  ELSIF NEW.last_payment_error IS NOT NULL THEN
    NEW.payment_failed_at := COALESCE(NEW.payment_failed_at, now());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER track_platform_invoice_failure BEFORE INSERT OR UPDATE ON public.platform_invoices
FOR EACH ROW EXECUTE FUNCTION public.track_platform_invoice_failure();
REVOKE ALL ON FUNCTION public.track_platform_invoice_failure() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.practitioner_billing_status(_profile_id uuid)
 RETURNS TABLE(state text, has_access boolean, days_left integer, deadline timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  ps public.practitioner_subscriptions%ROWTYPE;
  p_created timestamptz;
  grace_end timestamptz;
BEGIN
  SELECT * INTO ps FROM public.practitioner_subscriptions WHERE profile_id = _profile_id LIMIT 1;

  IF ps.id IS NULL THEN
    SELECT created_at INTO p_created FROM public.profiles WHERE id = _profile_id;
    IF p_created IS NULL THEN
      RETURN QUERY SELECT 'blocked'::text, false, 0, NULL::timestamptz;
      RETURN;
    END IF;
    grace_end := p_created + interval '30 days';
    IF grace_end > now() THEN
      RETURN QUERY SELECT 'welcome'::text, true,
        GREATEST(0, EXTRACT(DAY FROM (grace_end - now()))::int), grace_end;
    ELSE
      RETURN QUERY SELECT 'blocked'::text, false, 0, grace_end;
    END IF;
    RETURN;
  END IF;

  IF ps.suspended_at IS NOT NULL THEN
    RETURN QUERY SELECT 'suspended'::text, false, 0, ps.suspended_at;
    RETURN;
  END IF;

  IF ps.comped THEN
    RETURN QUERY SELECT 'comped'::text, true, NULL::int, NULL::timestamptz;
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM public.platform_invoices i WHERE i.profile_id = _profile_id
    AND i.payment_failed_at IS NOT NULL AND i.amount_remaining_cents > 0 AND i.status <> 'paid')
    OR ps.status IN ('past_due','unpaid','canceled','incomplete','incomplete_expired') THEN
    RETURN QUERY SELECT 'blocked'::text, false, 0, NULL::timestamptz;
    RETURN;
  END IF;

  IF ps.status = 'active' THEN
    RETURN QUERY SELECT 'active'::text, true,
      CASE WHEN ps.current_period_end IS NOT NULL
           THEN GREATEST(0, EXTRACT(DAY FROM (ps.current_period_end - now()))::int)
           ELSE NULL END,
      ps.current_period_end;
    RETURN;
  END IF;

  -- Trial only counts while the trial end is genuinely in the future. A stale
  -- 'trialing' status with an expired trial_end must not keep access open.
  IF ps.trial_end IS NOT NULL AND ps.trial_end > now() THEN
    RETURN QUERY SELECT 'trial'::text, true,
      GREATEST(0, EXTRACT(DAY FROM (ps.trial_end - now()))::int), ps.trial_end;
    RETURN;
  END IF;

  IF ps.status = 'trialing' AND ps.trial_end IS NULL THEN
    RETURN QUERY SELECT 'trial'::text, true, NULL::int, NULL::timestamptz;
    RETURN;
  END IF;

  -- An expired trial locks immediately (no grace) -- the practitioner has
  -- never paid, so only the billing page stays reachable.
  IF ps.trial_end IS NOT NULL AND ps.trial_end <= now() THEN
    RETURN QUERY SELECT 'blocked'::text, false, 0, ps.trial_end;
    RETURN;
  END IF;

  RETURN QUERY SELECT 'blocked'::text, false, 0, NULL::timestamptz;
END;
$function$;
CREATE OR REPLACE FUNCTION public.public_booking_payment_access(_profile_id uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE ps public.practitioner_subscriptions%ROWTYPE; failed_at timestamptz;
BEGIN
  SELECT * INTO ps FROM public.practitioner_subscriptions WHERE profile_id = _profile_id LIMIT 1;
  IF ps.suspended_at IS NOT NULL THEN RETURN false; END IF;
  IF ps.comped THEN RETURN true; END IF;
  SELECT min(i.payment_failed_at) INTO failed_at FROM public.platform_invoices i
    WHERE i.profile_id = _profile_id AND i.payment_failed_at IS NOT NULL
      AND i.amount_remaining_cents > 0 AND i.status <> 'paid';
  IF failed_at IS NULL AND ps.status IN ('past_due','unpaid','canceled','incomplete','incomplete_expired') THEN
    failed_at := ps.current_period_end;
    IF failed_at IS NULL THEN RETURN false; END IF;
  END IF;
  RETURN failed_at IS NULL OR now() < failed_at + interval '3 days';
END;
$$;
REVOKE ALL ON FUNCTION public.public_booking_payment_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_booking_payment_access(uuid) TO anon, authenticated, service_role;
