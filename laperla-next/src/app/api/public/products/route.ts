import { NextResponse } from 'next/server'
import {
  getFeaturedProductsWithClient,
  getProductsFromDbWithClient,
  getUrunlerCardsWithClient,
} from '@/lib/api/products'
import { mergeFeaturedWithAllForHome } from '@/lib/products'
import { signProductImageUrls } from '@/lib/storage/sign-product-images'
import { getCatalogSupabase } from '@/lib/supabase/catalog-client'
import type { ProductCard } from '@/types/product'

/**
 * Vitrin ürünleri — sunucuda Supabase (service role tercih; görseller için imzalı URL).
 * ?mode=home&limit=8 | ?mode=all
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const mode = searchParams.get('mode') || 'all'
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 8))

  const catalog = getCatalogSupabase()
  if (!catalog) {
    return NextResponse.json({ error: 'Supabase yapılandırılmadı' }, { status: 500 })
  }

  const { client, usesServiceRole } = catalog

  const allRes = await getProductsFromDbWithClient(client)
  let allProducts: ProductCard[] = []
  if (!allRes.error && allRes.data && allRes.data.length > 0) {
    allProducts = allRes.data
  } else {
    allProducts = await getUrunlerCardsWithClient(client)
  }

  let cards: ProductCard[]
  if (mode === 'home') {
    const { data: featured, error: feErr } = await getFeaturedProductsWithClient(client, limit)
    const feat = !feErr && featured && featured.length > 0 ? featured : []
    cards = mergeFeaturedWithAllForHome(feat, allProducts, limit)
  } else {
    cards = allProducts
  }

  if (usesServiceRole) {
    cards = await signProductImageUrls(cards, client)
  }

  return NextResponse.json(cards)
}
