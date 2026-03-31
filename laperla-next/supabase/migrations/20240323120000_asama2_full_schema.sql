-- La Perla Aşama 2: Tam şema (asama2_supabase.md)
-- urunler tablosu korunur; products ile senkron/veri taşınır

-- ---------------------------------------------------------------------------
-- Kategoriler
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  emoji TEXT,
  description TEXT,
  image_url TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO categories (name, slug, emoji, sort_order) VALUES
  ('Eşarplar', 'esarplar', '🧣', 1),
  ('Çantalar', 'cantalar', '👜', 2),
  ('Takılar', 'takilar', '💍', 3),
  ('Aksesuar', 'aksesuar', '🎩', 4),
  ('Hediyeler', 'hediyeler', '🎁', 5)
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Ürünler (doc: products)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  brand TEXT,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  old_price NUMERIC(10,2),
  category TEXT NOT NULL CHECK (category IN ('esarp', 'canta', 'taki', 'aksesuar')),
  badge TEXT CHECK (badge IS NULL OR badge IN ('Yeni', 'İndirim')),
  stock INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  image_url TEXT,
  bg_gradient TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Ürün görselleri
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt TEXT,
  is_primary BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Profiller (Supabase Auth)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  birth_date DATE,
  avatar_url TEXT,
  auth_provider TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Siparişler & kalemler
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipping_cost NUMERIC(10,2) DEFAULT 0,
  discount NUMERIC(10,2) DEFAULT 0,
  payment_method TEXT,
  payment_status TEXT DEFAULT 'pending',
  shipping_address JSONB,
  cargo_company TEXT,
  tracking_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_image TEXT,
  brand TEXT,
  price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC(10,2) NOT NULL
);

-- ---------------------------------------------------------------------------
-- Adresler, favoriler, kuponlar
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  neighborhood TEXT,
  full_address TEXT NOT NULL,
  postal_code TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value NUMERIC(10,2) NOT NULL,
  min_order NUMERIC(10,2),
  max_uses INTEGER,
  used_count INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- urunler -> products taşıma (products boşsa ve urunler varsa)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'urunler'
  ) AND NOT EXISTS (SELECT 1 FROM products LIMIT 1) THEN
    INSERT INTO products (name, slug, brand, description, price, old_price, category, badge, stock, is_active, is_featured, image_url, bg_gradient, sort_order)
    SELECT
      u.name,
      v.slug,
      u.brand,
      u."desc",
      u.price::numeric,
      u.old_price::numeric,
      u.category,
      u.badge,
      10,
      COALESCE(u.active, true),
      true,
      u.image_url,
      u.bg_gradient,
      u.sort_order
    FROM urunler u
    JOIN (VALUES
      (1, 'desenli-ipek-esarp'),
      (2, 'coach-signature-tote'),
      (3, 'pashmina-buyuk-sal'),
      (4, 'altin-bileklik-seti'),
      (5, 'guess-logo-omuz'),
      (6, 'cicekli-ipek-esarp'),
      (7, 'fiyonklu-sapka'),
      (8, 'ck-logo-deri-cuzdan')
    ) AS v(ord, slug) ON v.ord = u.sort_order
    ON CONFLICT (slug) DO NOTHING;
  END IF;
END $$;

-- products hâlâ boşsa doküman seed’i
INSERT INTO products (name, slug, brand, description, price, old_price, category, badge, stock, is_active, is_featured, sort_order)
SELECT name, slug, brand, description, price, old_price, category, badge, stock, is_active, is_featured, sort_order
FROM (VALUES
  ('Mihrie Desenli İpek Eşarp'::text, 'mihrie-desenli-ipek'::text, 'Mihrie'::text, '90×90cm · İpek'::text, 890::numeric, 1200::numeric, 'esarp'::text, 'Yeni'::text, 15, true, true, 1),
  ('Signature Tote', 'coach-signature-tote-seed', 'Coach', 'Büyük Boy · Siyah', 4500, NULL, 'canta', NULL, 5, true, true, 2),
  ('Pashmina Büyük Şal', 'pashmina-buyuk-sal-seed', 'La Perla', '70×180cm · Çok Renk', 650, 850, 'esarp', 'İndirim', 20, true, true, 3),
  ('Altın Bileklik Seti', 'altin-bileklik-seti-seed', 'La Perla', '5''li Set · Altın Kaplama', 380, NULL, 'taki', 'Yeni', 30, true, true, 4),
  ('Logo Omuz Çantası', 'guess-logo-omuz-seed', 'Guess', 'Orta Boy · Gri', 3200, NULL, 'canta', NULL, 8, true, true, 5),
  ('Çiçekli İpek Eşarp', 'cicekli-ipek-esarp-seed', 'Mihrie', '90×90cm · Pembe Tonlar', 950, NULL, 'esarp', 'Yeni', 12, true, true, 6),
  ('Fiyonklu Şapka', 'fiyonklu-sapka-seed', 'La Perla', 'Bej · Kadife Kurdele', 420, NULL, 'aksesuar', NULL, 10, true, true, 7),
  ('Logo Deri Cüzdan', 'ck-logo-deri-cuzdan-seed', 'Calvin Klein', 'Siyah · CK Logo', 1800, NULL, 'canta', NULL, 7, true, true, 8)
) AS v(name, slug, brand, description, price, old_price, category, badge, stock, is_active, is_featured, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1)
ON CONFLICT (slug) DO NOTHING;

-- İlk görsel: products.image_url -> product_images
INSERT INTO product_images (product_id, url, alt, is_primary, sort_order)
SELECT p.id, p.image_url, p.name, true, 0
FROM products p
WHERE p.image_url IS NOT NULL AND p.image_url <> ''
  AND NOT EXISTS (
    SELECT 1 FROM product_images pi WHERE pi.product_id = p.id
  );

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_public_read" ON products;
CREATE POLICY "products_public_read" ON products FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "categories_public_read" ON categories;
CREATE POLICY "categories_public_read" ON categories FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "product_images_public_read" ON product_images;
CREATE POLICY "product_images_public_read" ON product_images FOR SELECT USING (
  EXISTS (SELECT 1 FROM products pr WHERE pr.id = product_images.product_id AND pr.is_active = true)
);

DROP POLICY IF EXISTS "profiles_own" ON profiles;
DROP POLICY IF EXISTS "profiles_own_update" ON profiles;
DROP POLICY IF EXISTS "profiles_own_insert" ON profiles;
CREATE POLICY "profiles_own" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_own_update" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_own_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "orders_own" ON orders;
-- Misafir siparişleri anon ile listelenmesin; sadece giriş yapmış kullanıcı kendi siparişlerini görür
CREATE POLICY "orders_own" ON orders FOR SELECT USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

DROP POLICY IF EXISTS "order_items_via_order" ON order_items;
CREATE POLICY "order_items_via_order" ON order_items FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id
      AND auth.uid() IS NOT NULL
      AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "addresses_own" ON addresses;
CREATE POLICY "addresses_own" ON addresses FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "favorites_own" ON favorites;
CREATE POLICY "favorites_own" ON favorites FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "coupons_public_read" ON coupons;
CREATE POLICY "coupons_public_read" ON coupons FOR SELECT USING (is_active = true);

-- Realtime: Dashboard > Database > Replication veya:
-- ALTER PUBLICATION supabase_realtime ADD TABLE orders;
