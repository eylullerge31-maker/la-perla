# Storage - Ürün Fotoğrafları

## Bucket Oluşturma

1. Supabase Dashboard > Storage > New bucket
2. Ad: `product-images`
3. Public bucket: **Açık** (ürün resimleri herkese görünür olacak)
4. Create bucket

## Upload Politikası

Bucket oluştuktan sonra Policies'de:

- **SELECT (okuma)**: Herkese açık (public bucket zaten açık)
- **INSERT (yükleme)**: Sadece authenticated users veya service role (yönetim panelinden)

## Kullanım

Ürün fotoğrafı yükledikten sonra URL:
`https://[PROJECT_REF].supabase.co/storage/v1/object/public/product-images/[dosya-adı].jpg`

Bu URL'yi `urunler` tablosundaki `image_url` alanına kaydedin.
