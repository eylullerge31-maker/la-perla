-- La Perla Aşama 2 — tamamlama: profil tetikleyici, sipariş yazma RLS, admin, storage, realtime, kategori eşlemesi

-- ---------------------------------------------------------------------------
-- Admin kontrolü (JWT app_metadata veya user_metadata role = admin)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Kayıtta profil satırı (Auth → profiles)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, auth_provider)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_app_meta_data ->> 'provider'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
    updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Kategoriler: ürün filtresi anahtarı (UI / products.category ile eşleşir)
-- ---------------------------------------------------------------------------
ALTER TABLE categories ADD COLUMN IF NOT EXISTS product_category TEXT;

UPDATE categories SET product_category = CASE slug
  WHEN 'esarplar' THEN 'esarp'
  WHEN 'cantalar' THEN 'canta'
  WHEN 'takilar' THEN 'taki'
  WHEN 'aksesuar' THEN 'aksesuar'
  WHEN 'hediyeler' THEN 'all'
  ELSE product_category
END
WHERE product_category IS NULL;

-- ---------------------------------------------------------------------------
-- Hiç öne çıkan yoksa ilk 8 aktif ürünü öne çıkar
-- ---------------------------------------------------------------------------
UPDATE products p
SET is_featured = true
FROM (
  SELECT id FROM products WHERE is_active = true ORDER BY sort_order NULLS LAST, created_at LIMIT 8
) s
WHERE p.id = s.id
  AND NOT EXISTS (SELECT 1 FROM products WHERE is_featured = true AND is_active = true);

-- ---------------------------------------------------------------------------
-- Siparişler: giriş yapmış kullanıcı kendi siparişini oluşturur / günceller
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "orders_insert_own" ON orders;
CREATE POLICY "orders_insert_own" ON orders FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles pr WHERE pr.id = auth.uid())
  );

DROP POLICY IF EXISTS "orders_update_own" ON orders;
CREATE POLICY "orders_update_own" ON orders FOR UPDATE
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid())
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

DROP POLICY IF EXISTS "order_items_insert_own" ON order_items;
CREATE POLICY "order_items_insert_own" ON order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND auth.uid() IS NOT NULL
        AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "order_items_update_own" ON order_items;
CREATE POLICY "order_items_update_own" ON order_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND auth.uid() IS NOT NULL
        AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "order_items_delete_own" ON order_items;
CREATE POLICY "order_items_delete_own" ON order_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND auth.uid() IS NOT NULL
        AND o.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Admin: ürün / görsel / kategori yönetimi (anon okuma politikaları ayrı)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "products_admin_write" ON products;
CREATE POLICY "products_admin_write" ON products FOR ALL
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());

DROP POLICY IF EXISTS "product_images_admin_write" ON product_images;
CREATE POLICY "product_images_admin_write" ON product_images FOR ALL
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());

DROP POLICY IF EXISTS "categories_admin_write" ON categories;
CREATE POLICY "categories_admin_write" ON categories FOR ALL
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());

DROP POLICY IF EXISTS "coupons_admin_all" ON coupons;
CREATE POLICY "coupons_admin_all" ON coupons FOR ALL
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());

-- ---------------------------------------------------------------------------
-- Storage: ürün görselleri (public okuma), avatar (sadece sahibi), kategori görselleri
-- Bucket adları: product-images, products, categories, avatars
-- ---------------------------------------------------------------------------

-- Mevcut politikalarla çakışmayı önle
DROP POLICY IF EXISTS "laperla_storage_public_read_product_buckets" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_public_read_categories" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_admin_product_buckets" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_admin_categories" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_avatar_select_own" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_avatar_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_avatar_update_own" ON storage.objects;
DROP POLICY IF EXISTS "laperla_storage_avatar_delete_own" ON storage.objects;

CREATE POLICY "laperla_storage_public_read_product_buckets"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id IN ('product-images', 'products'));

CREATE POLICY "laperla_storage_public_read_categories"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'categories');

CREATE POLICY "laperla_storage_admin_product_buckets"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id IN ('product-images', 'products') AND public.laperla_is_admin())
  WITH CHECK (bucket_id IN ('product-images', 'products') AND public.laperla_is_admin());

CREATE POLICY "laperla_storage_admin_categories"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'categories' AND public.laperla_is_admin())
  WITH CHECK (bucket_id = 'categories' AND public.laperla_is_admin());

CREATE POLICY "laperla_storage_avatar_select_own"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

CREATE POLICY "laperla_storage_avatar_insert_own"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

CREATE POLICY "laperla_storage_avatar_update_own"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

CREATE POLICY "laperla_storage_avatar_delete_own"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

-- ---------------------------------------------------------------------------
-- Realtime: canlı sipariş dinleme
-- ---------------------------------------------------------------------------
DO $do$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
END
$do$;
