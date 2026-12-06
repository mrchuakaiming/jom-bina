-- Expose a safe RPC wrapper for steward QR verification.
-- The private.resolve_passport_qr function is SECURITY DEFINER and role-checked,
-- but it lives in the private schema so PostgREST cannot call it directly.

BEGIN;

CREATE OR REPLACE FUNCTION public.resolve_passport_qr(target_qr_token uuid)
RETURNS TABLE (user_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT *
  FROM private.resolve_passport_qr(target_qr_token);
$$;

REVOKE ALL ON FUNCTION public.resolve_passport_qr(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_passport_qr(uuid) TO authenticated;

COMMIT;
