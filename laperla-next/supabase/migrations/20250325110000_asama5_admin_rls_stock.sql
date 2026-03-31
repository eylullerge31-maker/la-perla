-- Aşama 5: Admin müşteri listesi için profil okuma; ürün başına stok uyarı eşiği

CREATE OR REPLACE FUNCTION public.laperla_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
      OR coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false);
$$;

DROP POLICY IF EXISTS "profiles_admin_select" ON public.profiles;
CREATE POLICY "profiles_admin_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.laperla_is_admin());

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_alert_below INTEGER DEFAULT 3;
