ALTER TABLE public.marketing_campaigns
  ADD COLUMN IF NOT EXISTS batch_released integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS next_batch_at timestamptz,
  ADD COLUMN IF NOT EXISTS paused_at timestamptz;

COMMENT ON COLUMN public.marketing_campaigns.batch_released IS 'Recipients released for sending so far (grows one hourly batch at a time).';
COMMENT ON COLUMN public.marketing_campaigns.next_batch_at IS 'Earliest time the next hourly batch may be released.';
COMMENT ON COLUMN public.marketing_campaigns.paused_at IS 'Set while the clinic has paused a campaign that is part-way through sending.';

CREATE OR REPLACE FUNCTION public.marketing_queue_backlog()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pgmq'
AS $$
  SELECT count(*)::integer
  FROM pgmq.q_transactional_emails
  WHERE message->>'label' = 'marketing-broadcast';
$$;

REVOKE ALL ON FUNCTION public.marketing_queue_backlog() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.marketing_queue_backlog() TO service_role;