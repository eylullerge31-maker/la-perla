import { getCategoriesFromDb } from '@/lib/api/products'
import type { ProductCategory } from '@/types/product'

export type CategoryFilter = ProductCategory | 'all'

export type CategoryTile = {
  filter: CategoryFilter
  name: string
  emoji: string
  description: string
  gradient: string
  slug: string
  imageUrl?: string | null
}

const GRADIENT_BY_FILTER: Record<string, string> = {
  esarp: 'linear-gradient(160deg,#E09C9B,#F5C4C4)',
  canta: 'linear-gradient(160deg,#C47878,#E09C9B)',
  taki: 'linear-gradient(160deg,#C9A84C,#E09C9B)',
  aksesuar: 'linear-gradient(160deg,#B46868,#E09C9B)',
  all: 'linear-gradient(160deg,#A85A5A,#D08888)',
}

/** SSR / ilk boyama için (DB boşsa da aynısı kullanılır) */
export const homeCategoryTilesFallback: CategoryTile[] = [
  { filter: 'esarp', slug: 'esarplar', name: 'Eşarplar', emoji: '🧣', description: 'İpek · Şal · Fular', gradient: GRADIENT_BY_FILTER.esarp },
  { filter: 'canta', slug: 'cantalar', name: 'Çantalar', emoji: '👜', description: 'Coach · Guess · CK', gradient: GRADIENT_BY_FILTER.canta },
  { filter: 'taki', slug: 'takilar', name: 'Takılar', emoji: '💍', description: 'Bileklik · Kolye', gradient: GRADIENT_BY_FILTER.taki },
  { filter: 'aksesuar', slug: 'aksesuar', name: 'Aksesuar', emoji: '🎩', description: 'Şapka · Ayakkabı', gradient: GRADIENT_BY_FILTER.aksesuar },
  { filter: 'all', slug: 'hediyeler', name: 'Hediyeler', emoji: '🎁', description: 'Özel Paket', gradient: GRADIENT_BY_FILTER.all },
]

function normalizeFilter(raw: string | null | undefined): CategoryFilter {
  if (!raw || raw === 'all') return 'all'
  if (raw === 'esarp' || raw === 'canta' || raw === 'taki' || raw === 'aksesuar') return raw
  return 'all'
}

/** Ana sayfa kategori kartları — önce `categories` tablosu */
export async function getCategoryTiles(): Promise<CategoryTile[]> {
  const { data, error } = await getCategoriesFromDb()
  if (error || !data?.length) return homeCategoryTilesFallback

  return data.map((row: Record<string, unknown>) => {
    const slug = String(row.slug ?? '')
    const productCategory = row.product_category != null ? String(row.product_category) : null
    const filter = normalizeFilter(productCategory)
    const gradient =
      filter !== 'all' && GRADIENT_BY_FILTER[filter]
        ? GRADIENT_BY_FILTER[filter]
        : GRADIENT_BY_FILTER.all
    return {
      filter,
      slug,
      name: String(row.name ?? slug),
      emoji: (row.emoji as string) || '📦',
      description: (row.description as string) || '',
      gradient,
      imageUrl: (row.image_url as string) || null,
    }
  })
}

/** /urunler filtre butonları */
export async function getProductFilterOptions(): Promise<{ value: string; label: string }[]> {
  const tiles = await getCategoryTiles()
  const ordered: { value: string; label: string }[] = [{ value: 'all', label: 'Tümü' }]
  const want = ['esarp', 'canta', 'taki', 'aksesuar'] as const
  for (const key of want) {
    const t = tiles.find((x) => x.filter === key)
    if (t) ordered.push({ value: key, label: t.name })
  }
  if (ordered.length === 1) {
    return [
      { value: 'all', label: 'Tümü' },
      { value: 'esarp', label: 'Eşarplar' },
      { value: 'canta', label: 'Çantalar' },
      { value: 'taki', label: 'Takılar' },
      { value: 'aksesuar', label: 'Aksesuar' },
    ]
  }
  return ordered
}
