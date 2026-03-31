-- Aşama 5: Site içeriği (duyuru, hero, mağaza, sosyal) — tek satır
CREATE TABLE IF NOT EXISTS public.site_content (
  id INTEGER PRIMARY KEY DEFAULT 1,
  CONSTRAINT site_content_singleton CHECK (id = 1),
  announcement TEXT DEFAULT '🌸 500 TL üzeri ücretsiz kargo · WhatsApp sipariş · @laperla_esarp',
  hero_tag TEXT DEFAULT '✦ Yeni Sezon Koleksiyonu',
  hero_title TEXT DEFAULT 'Zarafetin',
  hero_title_em TEXT DEFAULT 'Dokunuşu',
  hero_sub TEXT DEFAULT 'İpek eşarplar, tasarım çantalar & özel aksesuarlar',
  stat_products TEXT DEFAULT '500+',
  stat_years TEXT DEFAULT '10+',
  stat_customers TEXT DEFAULT '5K+',
  store_address TEXT DEFAULT 'Mağaza adresiniz buraya — İlçe, Şehir',
  store_hours TEXT DEFAULT 'Hafta içi: 09:00–20:00 · Cumartesi: 09:00–21:00 · Pazar: 11:00–18:00',
  store_phone TEXT DEFAULT '+90 XXX XXX XX XX',
  instagram_user TEXT DEFAULT 'laperla_esarp',
  whatsapp_e164 TEXT DEFAULT '900000000000',
  updated_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.site_content (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_content_select_public" ON public.site_content;
CREATE POLICY "site_content_select_public" ON public.site_content
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "site_content_admin_update" ON public.site_content;
CREATE POLICY "site_content_admin_update" ON public.site_content
  FOR UPDATE TO authenticated
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());

DROP POLICY IF EXISTS "site_content_admin_insert" ON public.site_content;
CREATE POLICY "site_content_admin_insert" ON public.site_content
  FOR INSERT TO authenticated
  WITH CHECK (public.laperla_is_admin());
