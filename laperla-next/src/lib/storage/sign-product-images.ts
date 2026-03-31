import type { SupabaseClient } from '@supabase/supabase-js'
import type { ProductCard } from '@/types/product'

/** /storage/v1/object/public/{bucket}/{path...} */
const STORAGE_PUBLIC_RE = /\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/

export function parsePublicStoragePath(url: string): { bucket: string; path: string } | null {
  try {
    const u = new URL(url)
    const m = u.pathname.match(STORAGE_PUBLIC_RE)
    if (!m) return null
    return { bucket: m[1], path: decodeURIComponent(m[2]) }
  } catch {
    return null
  }
}

/** Private bucket veya tarayıcıdan erişim sorununda: kısa ömürlü imzalı URL (sadece service client) */
export async function signProductImageUrls(cards: ProductCard[], supabase: SupabaseClient): Promise<ProductCard[]> {
  return Promise.all(
    cards.map(async (c) => {
      const url = c.imageUrl
      if (!url) return c
      if (!url.includes('supabase.co') || !url.includes('/storage/')) return c

      const ref = parsePublicStoragePath(url)
      if (!ref) return c

      const { data, error } = await supabase.storage.from(ref.bucket).createSignedUrl(ref.path, 60 * 60 * 24 * 365)
      if (error || !data?.signedUrl) return c
      return { ...c, imageUrl: data.signedUrl }
    })
  )
}
