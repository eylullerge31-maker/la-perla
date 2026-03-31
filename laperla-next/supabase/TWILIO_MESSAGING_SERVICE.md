# Twilio Messaging Service Kurulumu

SMS OTP göndermek için Twilio bir **Messaging Service** (MG ile başlayan SID) gerektirir.

## Adım 1: Messaging Service oluştur

1. [Twilio Console](https://console.twilio.com) → Sol menü **Messaging** → **Services**
2. **Create Messaging Service** butonuna tıklayın
3. **Friendly name:** `La Perla SMS` (veya istediğiniz isim)
4. **Use case:** "Verify users or allow 2FA" veya "Send marketing" seçin
5. **Create** ile tamamlayın

## Adım 2: Telefon numarası ekle

1. Oluşturduğunuz servise tıklayın
2. **Sender Pool** veya **Phone Numbers** sekmesine gidin
3. **Add Senders** → **Add Phone Numbers**
4. Satın aldığınız numarayı seçin (örn. +1 318 583 6906) → **Add**
5. **Service SID** (MG ile başlayan) sayfanın üstünde görünür — kopyalayın

## Adım 3: Supabase'e ekle

**Seçenek A – Masaüstü dosyasına ekleyip script çalıştırın:**

`twilio-credentials.txt` dosyasına şu satırı ekleyin:
```
Message Service SID: MGxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Sonra:
```bash
npm run auth:set-twilio
```

**Seçenek B – Ortam değişkeni ile:**
```bash
TWILIO_MESSAGE_SERVICE_SID=MGxxxxxxxx npm run auth:set-twilio
```

## Ücretsiz deneme notu

Trial hesapta sadece **Verified Caller IDs** listesindeki numaralara SMS gider. Kendi numaranızı ekleyin:
- **Phone Numbers** → **Manage** → **Verified Caller IDs** → **Add**
