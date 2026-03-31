# Supabase Kurulumu — La Perla

## ⚡ Tek Komutla Otomatik Kurulum

1. **Supabase hesabı:** [supabase.com](https://supabase.com) → Giriş yapın
2. **Token oluşturun:** [Account → Tokens](https://supabase.com/dashboard/account/tokens) → "Generate new token" → İsim: `laperla`
3. **Token'ı kopyalayın** (sbp_xxx... ile başlar)
4. **`.env.local`** dosyasında `SUPABASE_ACCESS_TOKEN=` satırına yapıştırın
5. **Çalıştırın:**
   ```bash
   npm run supabase:setup
   ```

Script otomatik olarak:
- Mevcut projenizi kullanır VEYA yeni `laperla` projesi oluşturur
- Ürünler, müşteriler, siparişler tablolarını kurar
- `product-images` Storage bucket'ını oluşturur
- `.env.local` dosyasını hazırlar

---

## Manuel Kurulum (Alternatif)

Script çalışmazsa:

1. [supabase.com](https://supabase.com) → New Project → `laperla`
2. SQL Editor'de `supabase/migrations/001_initial_schema.sql` çalıştırın
3. Storage → New bucket → `product-images` (Public)
4. Project Settings → API → URL ve anon key'i `.env.local`'e ekleyin

---

## Ürün Yönetimi

Supabase Dashboard → **Table Editor** → `urunler`

- Yeni ürün: Insert row
- Fotoğraf: Storage'a yükleyin, URL'yi `image_url` alanına yapıştırın
