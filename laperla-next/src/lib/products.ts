import { getSupabase } from './supabase'
import { getProductsFromDb, getFeaturedProducts } from './api/products'
import type { LegacyUrun, ProductCard, ProductCategory } from '@/types/product'

export type { ProductCard, ProductCategory }

const DEFAULT_GRADIENTS: Record<ProductCategory, string> = {
  esarp: 'linear-gradient(160deg,#E8B4B833,#C9906066)',
  canta: 'linear-gradient(160deg,#C4787833,#E09C9B66)',
  taki: 'linear-gradient(160deg,#C9A84C33,#C4787866)',
  aksesuar: 'linear-gradient(160deg,#C9A84C22,#E09C9B55)',
}

function mapUrunlerRow(p: LegacyUrun): ProductCard {
  return {
    cat: p.category,
    brand: p.brand,
    name: p.name,
    desc: p.desc,
    price: p.price,
    oldPrice: p.old_price ?? undefined,
    badge: p.badge ?? undefined,
    badgeNew: p.badge === 'Yeni',
    bg: p.bg_gradient || DEFAULT_GRADIENTS[p.category] || DEFAULT_GRADIENTS.esarp,
    imageUrl: p.image_url ?? undefined,
  }
}

async function getProductsFromUrunler(): Promise<ProductCard[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  try {
    const { data, error } = await supabase
      .from('urunler')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true })

    if (error || !data?.length) return []
    return (data as LegacyUrun[]).map(mapUrunlerRow)
  } catch {
    return []
  }
}

/**
 * Önce `products` + product_images; tablo yoksa / boşsa `urunler` yedeği
 */
export async function getProducts(): Promise<ProductCard[]> {
  const { data, error } = await getProductsFromDb()
  if (!error && data && data.length > 0) {
    return data
  }
  return getProductsFromUrunler()
}

/**
 * Kategori filtresi (veritabanı)
 */
export async function getProductsByCategory(category: string): Promise<ProductCard[]> {
  if (!category || category === 'all') {
    return getProducts()
  }
  const { data, error } = await getProductsFromDb(category)
  if (!error && data && data.length > 0) {
    return data
  }
  const all = await getProductsFromUrunler()
  return all.filter((p) => p.cat === category)
}

export function productDedupeKey(p: ProductCard): string {
  if (p.id) return `id:${p.id}`
  if (p.slug) return `slug:${p.slug}`
  return `n:${p.name}|${p.brand}|${p.cat}`
}

/** Ana sayfa: öne çıkanlar + kalan kotayı diğer ürünler doldurur (`/api/public/products` ile paylaşılır) */
export function mergeFeaturedWithAllForHome(featured: ProductCard[], all: ProductCard[], limit: number): ProductCard[] {
  const feat = featured.length > 0 ? featured : []
  if (feat.length === 0) return all.slice(0, limit)
  const seen = new Set(feat.map(productDedupeKey))
  const rest = all.filter((p) => !seen.has(productDedupeKey(p)))
  return [...feat, ...rest].slice(0, limit)
}

/**
 * Ana sayfa vitrini: önce öne çıkanlar (sıra korunur), kalan kotayı diğer aktif ürünler doldurur.
 * Canlı sitede `/api/public/products?mode=home` kullanın.
 */
export async function getFeaturedOrAllProducts(limit = 8): Promise<ProductCard[]> {
  const [{ data: featured, error: feErr }, all] = await Promise.all([getFeaturedProducts(limit), getProducts()])
  const feat = !feErr && featured && featured.length > 0 ? featured : []
  return mergeFeaturedWithAllForHome(feat, all, limit)
}
