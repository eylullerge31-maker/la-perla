# Aşama 3.1 — Auth Kurulumu

## Supabase Dashboard Ayarları

### Google OAuth
1. **Authentication → Providers → Google** → aç
2. Google Cloud Console’da OAuth 2.0 istemci oluştur
3. **Authorized redirect URIs** ekle: `https://[proje-ref].supabase.co/auth/v1/callback`
4. Client ID + Secret’ı Supabase’e yapıştır

### URL Configuration
1. **Authentication → URL Configuration**
2. **Site URL:** `http://localhost:3000` (geliştirme) veya canlı site
3. **Redirect URLs:** `http://localhost:3000/auth/callback`, `https://siteniz.com/auth/callback`

**Otomatik (Management API):** `.env.local` içinde `SUPABASE_ACCESS_TOKEN` varsa:
```bash
npm run auth:set-redirect-url
```
Bu script `http://localhost:3000/auth/callback` ve `http://localhost:3000/**` URL'lerini ekler.

### Telefon (SMS)
1. **Authentication → Providers → Phone** → aç
2. Twilio hesabı bağla (Supabase üzerinden talimatlar)

### E-posta
- Varsayılan etkin
- E-posta doğrulama: **Authentication → Providers → Email** → "Confirm email" açık/kapalı
