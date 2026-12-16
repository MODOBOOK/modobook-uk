ALTER TABLE public.email_send_state
  ADD COLUMN IF NOT EXISTS marketing_hourly_cap integer NOT NULL DEFAULT 60;

COMMENT ON COLUMN public.email_send_state.marketing_hourly_cap IS 'Marketing emails sent per hour across every clinic. Keep below the workspace app-email hourly limit so booking emails always have room.';