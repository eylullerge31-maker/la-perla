-- Aşama 5: Admin rol kontrolünü daha sağlam yap
-- - Önce JWT metadata'dan rol oku (auth.jwt())
-- - Sonra auth.users raw metadata'dan rol oku

CREATE OR REPLACE FUNCTION public.laperla_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (
      coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
      OR coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false)
      OR EXISTS (
        SELECT 1
        FROM auth.users u
        WHERE u.id = auth.uid()
          AND (
            coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
            OR coalesce(u.raw_user_meta_data ->> 'role', '') = 'admin'
          )
      )
    );
$$;

