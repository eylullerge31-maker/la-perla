-- Aşama 5: Admin yetkisi — JWT metadata yerine auth.users’tan rol oku
-- Böylece admin rolü set edildikten sonra token refresh beklemek gerekmez.

CREATE OR REPLACE FUNCTION public.laperla_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = auth.uid()
      AND (
        coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
        OR coalesce(u.raw_user_meta_data ->> 'role', '') = 'admin'
      )
  );
$$;

