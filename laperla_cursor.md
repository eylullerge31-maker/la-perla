# La Perla — Eşarp & Aksesuar | Web Sitesi Teknik Dokümantasyonu

> Cursor'da geliştirme için hazırlanmış referans dökümanı.  
> Mevcut dosya: `laperla_web.html` (tek dosya, sıfır bağımlılık)

---

## 🎨 Renk Paleti (CSS Variables)

```css
:root {
  --rose: #E09C9B;        /* Ana pembe — logonun tam rengi */
  --rose-dark: #C47878;   /* Koyu pembe — hover, buton, gradient */
  --rose-deep: #A85A5A;   /* Derin pembe — ikincil yazılar */
  --rose-pale: #F5E0E0;   /* Açık pembe — kart arka planları */
  --gold: #C9A84C;        /* Altın — vurgular, badge, çizgiler */
  --gold-light: #E2C97E;  /* Açık altın — italik başlıklar */
  --gold-pale: #F0E0B0;   /* Soluk altın — koyu bg üzeri yazı */
  --brown: #7A3A3A;       /* Koyu pembe-kahve — başlıklar, navbar */
  --brown-mid: #A85A5A;   /* Orta ton — fiyatlar */
  --cream: #FDF5F5;       /* Krem pembe — section arka planı */
  --white: #FFFAFA;       /* Beyaz pembe — kart arka planı */
}
```

### Sabit Renkler (variable dışında)
| Kullanım | Renk Kodu |
|----------|-----------|
| Duyuru çubuğu bg | `#C47878` |
| Marquee bg | `#C47878` |
| Footer bg | `#8C4848` |
| Hero gradient başlangıç | `#C47878` |
| Hero gradient bitiş | `#E09C9B` |
| WhatsApp yeşil | `#25D366` |

---

## 🗂️ Sayfa Yapısı (HTML Bölümleri)

```
body
├── .ann                    → Duyuru çubuğu
├── nav                     → Sticky navigasyon
├── .hero                   → Hero section (2 kolonlu grid)
│   ├── .hero-left          → Yazılar + butonlar + stats + markalar
│   └── .hero-right         → 3 görsel kart (grid)
├── .mq-wrap                → Kayan yazı bandı (marquee)
├── section.cats-sec        → Kategoriler (5 kart)
├── section.prod-sec        → Ürünler (4 kolonlu grid + filtre)
├── div.feats               → Özellikler bandı (4 kart)
├── section.insta-sec       → Instagram bölümü
├── section.store-sec       → Mağaza bilgisi + harita
├── footer                  → Logo + linkler + ödeme
├── a.fwa                   → Sabit WhatsApp butonu (sağ alt)
├── div.modal-bg            → Ürün detay modal (popup)
├── div.cart-overlay        → Sepet overlay
└── div.cart-sidebar        → Sepet sidebar (sağdan kayar)
```

---

## 📐 Layout & Grid Sistemi

### Hero Section
```css
.hero {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  align-items: center;
  height: calc(100vh - 100px);
  max-height: 700px;
  padding: 0 60px;
}
```

### Hero Sol İçerik Sırası
1. `.hero-tag` — "✦ Yeni Sezon Koleksiyonu"
2. `.hero-title` — "Zarafetin / *Dokunuşu*" (72px)
3. `.hero-sub` — Alt başlık
4. `.hero-btns` — CTA butonları
5. `.hero-stats` — 500+ Ürün · 10+ Yıl · 5K+ Müşteri
6. `.hero-brands` — Marka etiketleri

### Hero Sağ Kartlar
```css
.hero-right {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  height: 420px;
}
.hc1 { grid-row: span 2; }  /* Sol tam boy */
.hc2, .hc3 { /* Sağ üst ve alt */ }
```

### Kategoriler
```css
.cats-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
  padding: 0 60px;
}
```

### Ürünler
```css
.pgrid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  padding: 0 60px;
}
```

### Özellikler Bandı
```css
.feats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
  padding: 60px;
  background: linear-gradient(135deg, #C47878 0%, #E09C9B 100%);
}
```

---

## 📱 Responsive Breakpoints

### Tablet (max-width: 1024px)
- Nav padding: `30px`
- Nav linkleri: **gizli**
- Hero: tek kolon, hero-right gizli
- Kategoriler: 3 kolon
- Ürünler: 3 kolon
- Özellikler: 2 kolon
- Instagram: 3 kolon
- Mağaza: tek kolon

### Mobil (max-width: 680px)
- Nav: `16px` padding, `60px` yükseklik
- Hero title: `48px`
- Kategoriler: 2 kolon (son kart gizli)
- Ürünler: 2 kolon
- Filtre bar: yatay scroll
- Hero stats: küçük fontlar
- Hero brands: **gizli**
- Modal: tek kolon
- Cart sidebar: tam genişlik

---

## ⚙️ JavaScript Fonksiyonları

```javascript
// Sepet işlemleri
addCart(name, price)     // Sepete ürün ekle
removeCart(index)        // Sepetten ürün çıkar
updateCartUI()           // Sepet UI'ını güncelle
openCart()               // Sepet sidebar'ı aç
closeCart()              // Sepet sidebar'ı kapat

// Modal işlemleri
openModal(name, brand, price, desc)  // Ürün detay modalı aç
closeModal()                          // Modalı kapat
addFromModal()                        // Modal'dan sepete ekle

// Filtre
filterProd(btn, cat)    // Ürünleri kategoriye göre filtrele
                        // cat: 'all' | 'esarp' | 'canta' | 'taki' | 'aksesuar'

// Format
fmt(n)                  // Türk lirası formatı: 1500 → "1.500 ₺"
```

### Scroll Reveal
```javascript
const obs = new IntersectionObserver(...)
// .reveal class'lı elementler görünüme girince .visible class alır
// opacity: 0 → 1, translateY: 24px → 0
```

---

## 🧩 Component Sınıfları

### Butonlar
```css
.btn-gold    /* Altın gradient buton — primary CTA */
.btn-out     /* Outline buton — secondary CTA */
.wa-btn      /* WhatsApp yeşil buton — nav */
.wa-full     /* WhatsApp tam genişlik buton */
.padd-btn    /* Yuvarlak + butonu — ürün kartı */
.padd-hover  /* Hover'da kayarak gelen "Sepete Ekle" */
```

### Kartlar
```css
.pcard       /* Ürün kartı */
.cat         /* Kategori kartı */
.feat        /* Özellik kartı */
.insta-item  /* Instagram kare */
```

### Overlay & Modal
```css
.modal-bg       /* Karartma + merkezi modal kutusu */
.modal-box      /* 2 kolonlu modal içeriği */
.cart-sidebar   /* Sağdan kayan sepet paneli */
.cart-overlay   /* Sepet arkası karartma */
```

---

## 📦 Mevcut Ürünler (8 adet)

| # | İsim | Kategori | Fiyat | Badge |
|---|------|----------|-------|-------|
| 1 | Mihrie Desenli İpek Eşarp | esarp | 890 ₺ | Yeni |
| 2 | Coach Signature Tote | canta | 4.500 ₺ | — |
| 3 | Pashmina Büyük Şal | esarp | 650 ₺ | İndirim |
| 4 | Altın Bileklik Seti | taki | 380 ₺ | Yeni |
| 5 | Guess Logo Omuz Çantası | canta | 3.200 ₺ | — |
| 6 | Mihrie Çiçekli İpek Eşarp | esarp | 950 ₺ | Yeni |
| 7 | Fiyonklu Şapka | aksesuar | 420 ₺ | — |
| 8 | Calvin Klein Logo Deri Cüzdan | canta | 1.800 ₺ | — |

### Yeni Ürün Eklemek İçin
```html
<div class="pcard" data-cat="esarp" onclick="openModal('Ürün Adı','Marka',fiyat,'Açıklama')">
  <div class="pimg" style="background:...">
    <img src="urun-foto.jpg" style="width:100%;height:100%;object-fit:cover">
    <span class="pbadge pbadge-new">Yeni</span>
    <button class="padd-hover" onclick="event.stopPropagation();addCart('Ürün Adı',fiyat)">Sepete Ekle</button>
  </div>
  <div class="pinfo">
    <p class="pbrand">MARKA</p>
    <h3 class="pname">Ürün Adı</h3>
    <p class="pdesc">Açıklama</p>
    <div class="pfoot">
      <span class="pprice">X.XXX ₺</span>
      <button class="padd-btn" onclick="event.stopPropagation();addCart('Ürün Adı',fiyat)">+</button>
    </div>
  </div>
</div>
```

---

## 🔧 Yapılması Gerekenler (Cursor'da)

### Öncelikli
- [ ] **Telefon numarası** — `90XXXXXXXXXX` → gerçek numara (5 yerde geçiyor)
- [ ] **Mağaza adresi** — "Mağaza adresiniz buraya / İlçe, Şehir"
- [ ] **Çalışma saatleri** — mevcut saatleri güncelle
- [ ] **Ürün fotoğrafları** — `<img src="...">` ile placeholder'ları değiştir
- [ ] **Google Maps embed** — store-map div içine iframe ekle
- [ ] **Instagram görselleri** — insta-grid'deki placeholder'ları gerçek fotoğraflarla doldur

### Google Maps Ekleme
```html
<!-- .store-map div'ini şununla değiştir: -->
<div class="store-map">
  <iframe
    src="https://www.google.com/maps/embed?pb=!1m18..."
    width="100%" height="320"
    style="border:0;border-radius:16px"
    allowfullscreen loading="lazy">
  </iframe>
</div>
```

### WhatsApp Numarası Güncelleme
```
Ara-bul: 90XXXXXXXXXX
Değiştir: 905XXXXXXXXX  (başında 90, sonra numara)
```

### Ödeme Entegrasyonu (iyzico)
```javascript
// Ödemeye Geç butonuna ekle:
.cart-checkout onclick -> iyzico ödeme sayfasına yönlendir
```

---

## 🚀 Deploy

### Netlify Drop (En Kolay)
1. `app.netlify.com/drop` → dosyayı sürükle
2. Otomatik link: `https://xxxxx.netlify.app`

### Next.js'e Geçiş (İleride)
```bash
npx create-next-app@latest laperla --typescript --tailwind --app
```
Mevcut HTML'i şu şekilde parçalara böl:
- `components/Navbar.tsx`
- `components/Hero.tsx`
- `components/ProductGrid.tsx`
- `components/CartSidebar.tsx`
- `app/page.tsx`

Supabase ile ürün veritabanı:
```typescript
// lib/supabase.ts
const { data: products } = await supabase
  .from('products')
  .select('*')
  .eq('active', true)
```

---

## 📁 Dosya Boyutu

| Bileşen | Boyut |
|---------|-------|
| Toplam HTML | ~79 KB |
| Gömülü logo (base64) | ~27 KB |
| CSS | ~18 KB |
| JavaScript | ~3 KB |
| HTML içeriği | ~31 KB |

---

*La Perla Eşarp & Aksesuar — © 2025 Tüm hakları saklıdır 🌸*
