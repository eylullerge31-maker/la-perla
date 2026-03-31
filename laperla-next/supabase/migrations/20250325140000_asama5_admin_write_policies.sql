-- Aşama 5: Admin yazma policy'leri (products / product_images)
-- Eğer eski migration'lar policy'leri düşürmüş/oluşturmamışsa bu dosya garanti eder.

-- products: admin her şeyi yapabilsin
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "products_admin_write" ON public.products;
CREATE POLICY "products_admin_write" ON public.products
FOR ALL
TO authenticated
USING (public.laperla_is_admin())
WITH CHECK (public.laperla_is_admin());

-- product_images: admin ekle/sil/güncelle yapabilsin
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "product_images_admin_write" ON public.product_images;
CREATE POLICY "product_images_admin_write" ON public.product_images
FOR ALL
TO authenticated
USING (public.laperla_is_admin())
WITH CHECK (public.laperla_is_admin());

