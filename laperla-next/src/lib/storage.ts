import { getSupabase } from '@/lib/supabase'

/** Bucket: doc `products` — mevcut projede `product-images` kullanılıyorsa .env ile değiştirin */
const PRODUCTS_BUCKET =
  process.env.NEXT_PUBLIC_STORAGE_PRODUCTS_BUCKET || 'product-images'

/**
 * Ürün görseli yükle (istemci; kullanıcı girişi + storage politikası gerekir)
 */
export async function uploadProductImage(file: File, productId: string) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase yapılandırılmadı')

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const filename = `${productId}/${Date.now()}-${safeName}`

  const { error } = await supabase.storage.from(PRODUCTS_BUCKET).upload(filename, file, {
    cacheControl: '3600',
    upsert: false,
  })

  if (error) throw error

  const { data } = supabase.storage.from(PRODUCTS_BUCKET).getPublicUrl(filename)
  return data.publicUrl
}

export { PRODUCTS_BUCKET }
