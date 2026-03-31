# Aşama 4 — Sipariş yönetimi (özet)

## Canlı öncesi kontrol

```bash
npm run check:asama4    # place_order vb. var mı?
npm run vercel:env      # .env.local → Vercel Production (upsert)
```

`.env.local` içinde yoksa bile `NEXT_PUBLIC_SITE_URL` Vercel’e `https://laperla-next.vercel.app` yazılır.  
Resend ve WhatsApp için `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ORDER_ADMIN_EMAIL`, `NEXT_PUBLIC_ADMIN_WHATSAPP` satırlarını ekleyip `vercel:env` tekrar çalıştırın.

## Veritabanı

```bash
npm run db:apply-asama4
```

Uygulanır: `migrations/20250324120000_asama4_place_order.sql`  
Dosya başında `laperla_is_admin()` tanımı vardır (Aşama 2 atlanmış eski projelerde de RLS çalışsın diye).

- `place_order` — stok kontrolü, `LP-YYYY-NNNN` numara, 500₺+ ücretsiz kargo (kod ile uyumlu)
- `cancel_own_order` — yalnızca `pending`, stok iade
- `request_order_return` — `delivered` + son 14 gün
- `customer_email` sipariş satırında (JWT e-postası; kargo bildirimi için)
- Admin RLS: `orders_admin_all`, `order_items_admin_all` (JWT `role: admin`)

## Ortam değişkenleri

`.env.local.example` içindeki Resend ve `ORDER_ADMIN_EMAIL`, `NEXT_PUBLIC_ADMIN_WHATSAPP` satırları.

## Uygulama

| Özellik | Yer |
|--------|-----|
| Checkout 3 adım | `/odeme` |
| Teşekkür | `/siparis-tamamlandi/[id]` |
| Admin kargo / durum | `/admin/siparisler` |
| Müşteri: iptal, iade, realtime, takip linki | `/hesabim/siparislerim/[id]` |
| Sipariş sonrası e-posta | `POST /api/order/notify` |
| Kargo e-postası (admin) | `POST /api/order/notify-shipped` |

`react-email` şablonları yerine sunucuda HTML string kullanıldı; isterseniz sonra `@react-email/components` eklenebilir.
