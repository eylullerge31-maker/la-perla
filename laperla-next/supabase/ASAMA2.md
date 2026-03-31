# Aşama 2 — Supabase (özet)

## Veritabanı

```bash
npm run db:apply-asama2
```

Şu dosyalar sırayla uygulanır:

1. `migrations/20240323120000_asama2_full_schema.sql` — tablolar, RLS temeli, seed
2. `migrations/20240323140000_asama2_complete.sql` — profil tetikleyici, sipariş yazma, admin, storage politikaları, realtime

## Storage bucket’lar

```bash
npm run setup:storage
```

Oluşturulur: `product-images` (veya `.env`’deki isim), `products`, `categories`, `avatars`.

## Admin kullanıcı

Ürün/kategori/kupon yönetimi için JWT’de `role: admin` gerekir:

- Dashboard → **Authentication → Users** → kullanıcı → **Raw App Meta Data**:
  ```json
  { "role": "admin" }
  ```

## Görseller

Ürün fotoğrafları: Storage’a yükleme + `product_images` / `products.image_url` (sonraya bırakılabilir).

## Realtime

`orders` tablosu `supabase_realtime` yayınına eklenir (migration 40000). İstemcide:

```ts
supabase.channel('orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, handler).subscribe()
```
