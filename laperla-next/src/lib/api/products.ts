import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabase } from '@/lib/supabase'
import type { LegacyUrun, ProductCard, ProductCategory } from '@/types/product'

export type DbProduct = {
  id: string
  name: string
  slug: string
  brand: string | null
  description: string | null
  price: number | string
  old_price: number | string | null
  category: string
  badge: string | null
  stock: number | null
  is_active: boolean | null
  is_featured: boolean | null
  image_url: string | null
  bg_gradient: string | null
  sort_order: number | null
  product_images?: { url: string; alt?: string | null; is_primary: boolean | null }[] | null
}

const DEFAULT_GRADIENTS: Record<ProductCategory, string> = {
  esarp: 'linear-gradient(160deg,#E8B4B833,#C9906066)',
  canta: 'linear-gradient(160deg,#C4787833,#E09C9B66)',
  taki: 'linear-gradient(160deg,#C9A84C33,#C4787866)',
  aksesuar: 'linear-gradient(160deg,#C9A84C22,#E09C9B55)',
}

function num(v: number | string | null | undefined): number {
  if (v == null) return 0
  return typeof v === 'number' ? v : parseFloat(String(v))
}

export function mapDbProductToCard(p: DbProduct): ProductCard {
  const cat = p.category as ProductCategory
  const primary =
    p.product_images?.find((i) => i.is_primary) || p.product_images?.[0]
  const imageFromJoin = primary?.url
  return {
    id: p.id,
    slug: p.slug,
    cat,
    brand: p.brand ?? '',
    name: p.name,
    desc: p.description ?? '',
    price: Math.round(num(p.price)),
    oldPrice: p.old_price != null ? Math.round(num(p.old_price)) : undefined,
    badge: p.badge ?? undefined,
    badgeNew: p.badge === 'Yeni',
    bg: p.bg_gradient || DEFAULT_GRADIENTS[cat] || DEFAULT_GRADIENTS.esarp,
    imageUrl: imageFromJoin || p.image_url || undefined,
  }
}

export async function getProductsFromDbWithClient(
  supabase: SupabaseClient,
  category?: string
): Promise<{ data: ProductCard[] | null; error: Error | null }> {
  let q = supabase
    .from('products')
    .select('*, product_images(*)')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (category && category !== 'all') {
    q = q.eq('category', category)
  }

  const { data, error } = await q
  if (!error && data) {
    const cards = (data as DbProduct[]).map(mapDbProductToCard)
    return { data: cards, error: null }
  }

  let q2 = supabase.from('products').select('*').eq('is_active', true).order('sort_order', { ascending: true })
  if (category && category !== 'all') q2 = q2.eq('category', category)

  const { data: productsOnly, error: productsErr } = await q2
  if (productsErr || !productsOnly) return { data: null, error: productsErr || new Error('No products') }

  const ids = (productsOnly as DbProduct[]).map((p) => p.id)

  let imagesByProductId = new Map<string, NonNullable<DbProduct['product_images']>>()
  if (ids.length > 0) {
    const { data: images, error: imagesErr } = await supabase
      .from('product_images')
      .select('product_id, url, is_primary')
      .in('product_id', ids)
      .order('sort_order', { ascending: true })

    if (!imagesErr && images) {
      imagesByProductId = new Map<string, { url: string; alt?: string | null; is_primary: boolean | null }[]>()
      for (const im of images as any[]) {
        const pid = String(im.product_id)
        const list = imagesByProductId.get(pid) || []
        list.push({ url: im.url, alt: im.alt ?? null, is_primary: im.is_primary ?? null })
        imagesByProductId.set(pid, list)
      }
    }
  }

  const enriched = (productsOnly as DbProduct[]).map((p) => ({
    ...p,
    product_images: imagesByProductId.get(p.id) || [],
  }))
  const cards = enriched.map(mapDbProductToCard)
  return { data: cards, error: null }
}

/** Tüm aktif ürünler (opsiyonel kategori) — tarayıcı istemcisi */
export async function getProductsFromDb(category?: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null as ProductCard[] | null, error: new Error('No supabase') }
  return getProductsFromDbWithClient(supabase, category)
}

export async function getFeaturedProductsWithClient(supabase: SupabaseClient, limit = 8) {
  const { data, error } = await supabase
    .from('products')
    .select('*, product_images(*)')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('sort_order', { ascending: true })
    .limit(limit)

  if (!error && data) {
    const cards = (data as DbProduct[]).map(mapDbProductToCard)
    return { data: cards, error: null as Error | null }
  }

  const { data: productsOnly, error: productsErr } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('sort_order', { ascending: true })
    .limit(limit)

  if (productsErr || !productsOnly) return { data: null, error: productsErr || new Error('No featured products') }

  const ids = (productsOnly as DbProduct[]).map((p) => p.id)
  const { data: images, error: imagesErr } = ids.length
    ? await supabase
        .from('product_images')
        .select('product_id, url, is_primary')
        .in('product_id', ids)
        .order('sort_order', { ascending: true })
    : { data: [], error: null as any }

  const imagesByProductId = new Map<string, { url: string; alt?: string | null; is_primary: boolean | null }[]>()
  if (!imagesErr && images) {
    for (const im of images as any[]) {
      const pid = String(im.product_id)
      const list = imagesByProductId.get(pid) || []
      list.push({ url: im.url, alt: im.alt ?? null, is_primary: im.is_primary ?? null })
      imagesByProductId.set(pid, list)
    }
  }

  const enriched = (productsOnly as DbProduct[]).map((p) => ({
    ...p,
    product_images: imagesByProductId.get(p.id) || [],
  }))

  const cards = enriched.map(mapDbProductToCard)
  return { data: cards, error: null }
}

/** Slug ile tek ürün */
export async function getProductBySlug(slug: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: new Error('No supabase') }

  const { data, error } = await supabase
    .from('products')
    .select('*, product_images(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!error && data) return { data: mapDbProductToCard(data as DbProduct), error: null }
  if (error && !data) return { data: null, error: null }

  const { data: prodOnly, error: prodErr } = await supabase
    .from('products')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (prodErr || !prodOnly) return { data: null, error: prodErr || null }

  const { data: images, error: imagesErr } = await supabase
    .from('product_images')
    .select('product_id, url, is_primary')
    .eq('product_id', (prodOnly as DbProduct).id)
    .order('sort_order', { ascending: true })

  const enriched: DbProduct = {
    ...(prodOnly as DbProduct),
    product_images: imagesErr || !images ? [] : (images as any[]).map((im) => ({ url: im.url, alt: im.alt ?? null, is_primary: im.is_primary ?? null })),
  }

  return { data: mapDbProductToCard(enriched), error: null }
}

/** Öne çıkan ürünler — tarayıcı istemcisi */
export async function getFeaturedProducts(limit = 8) {
  const supabase = getSupabase()
  if (!supabase) return { data: null as ProductCard[] | null, error: new Error('No supabase') }
  return getFeaturedProductsWithClient(supabase, limit)
}

export async function getUrunlerCardsWithClient(supabase: SupabaseClient): Promise<ProductCard[]> {
  try {
    const { data, error } = await supabase
      .from('urunler')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true })

    if (error || !data?.length) return []
    return (data as LegacyUrun[]).map((p) => ({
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
    }))
  } catch {
    return []
  }
}

/** Kategoriler */
export async function getCategoriesFromDb() {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: new Error('No supabase') }

  return supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
}
