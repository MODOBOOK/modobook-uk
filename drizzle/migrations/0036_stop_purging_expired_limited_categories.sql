-- Expired limited-time categories are now archived (hidden from patients) instead of deleted.
CREATE OR REPLACE FUNCTION public.purge_expired_limited_categories()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Intentionally does nothing: expired limited-time categories and their
  -- treatments are kept so clinics can restore them.
  RETURN 0;
END; $function$;

COMMENT ON FUNCTION public.purge_expired_limited_categories() IS
  'DEPRECATED: no longer deletes anything. Expired limited-time categories stay saved and are hidden from the public menu.';

REVOKE ALL ON FUNCTION public.purge_expired_limited_categories() FROM PUBLIC, anon, authenticated;
