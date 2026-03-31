-- La Perla - Supabase Veritabanı Şeması
-- Bu dosyayı Supabase Dashboard > SQL Editor'de çalıştırın

-- ÜRÜNLER
CREATE TABLE IF NOT EXISTS urunler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('esarp', 'canta', 'taki', 'aksesuar')),
  "desc" TEXT NOT NULL,
  price INTEGER NOT NULL,
  old_price INTEGER,
  badge TEXT CHECK (badge IN ('Yeni', 'İndirim')),
  image_url TEXT,
  bg_gradient TEXT,
  active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- MÜŞTERİLER
CREATE TABLE IF NOT EXISTS musteriler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- SİPARİŞLER
CREATE TABLE IF NOT EXISTS siparisler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES musteriler(id),
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  items JSONB NOT NULL DEFAULT '[]',
  total INTEGER NOT NULL,
  status TEXT DEFAULT 'beklemede' CHECK (status IN ('beklemede', 'hazirlaniyor', 'kargoda', 'teslim_edildi', 'iptal')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS (Row Level Security) - Ürünler herkese açık okunabilir
ALTER TABLE urunler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ürünler herkese açık okuma" ON urunler FOR SELECT USING (true);

-- Siparişler ve müşteriler sadece servis role ile (panel/admin)
ALTER TABLE musteriler ENABLE ROW LEVEL SECURITY;
ALTER TABLE siparisler ENABLE ROW LEVEL SECURITY;

-- Örnek ürünler (mevcut tasarımla uyumlu)
INSERT INTO urunler (name, brand, category, "desc", price, old_price, badge, bg_gradient, sort_order) VALUES
  ('Desenli İpek Eşarp', 'Mihrie', 'esarp', '90×90cm · İpek', 890, 1200, 'Yeni', 'linear-gradient(160deg,#E8B4B833,#C9906066)', 1),
  ('Signature Tote', 'Coach', 'canta', 'Büyük Boy · Siyah', 4500, NULL, NULL, 'linear-gradient(160deg,#C4787833,#E09C9B66)', 2),
  ('Pashmina Büyük Şal', 'La Perla', 'esarp', '70×180cm · Çok Renk', 650, 850, 'İndirim', 'linear-gradient(160deg,#F5C4C433,#E09C9B66)', 3),
  ('Altın Bileklik Seti', 'La Perla', 'taki', '5''li Set · Altın Kaplama', 380, NULL, 'Yeni', 'linear-gradient(160deg,#C9A84C33,#C4787866)', 4),
  ('Logo Omuz Çantası', 'Guess', 'canta', 'Orta Boy · Gri', 3200, NULL, NULL, 'linear-gradient(160deg,#A85A5A33,#E09C9B66)', 5),
  ('Çiçekli İpek Eşarp', 'Mihrie', 'esarp', '90×90cm · Pembe Tonlar', 950, NULL, 'Yeni', 'linear-gradient(160deg,#F5C4C433,#E09C9B66)', 6),
  ('Fiyonklu Şapka', 'La Perla', 'aksesuar', 'Bej · Kadife Kurdele', 420, NULL, NULL, 'linear-gradient(160deg,#C9A84C22,#E09C9B55)', 7),
  ('Logo Deri Cüzdan', 'Calvin Klein', 'canta', 'Siyah · CK Logo', 1800, NULL, NULL, 'linear-gradient(160deg,#B4686833,#C4787866)', 8)
;
