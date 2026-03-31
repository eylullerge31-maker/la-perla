export type ProductCategory = 'esarp' | 'canta' | 'taki' | 'aksesuar'

export interface ProductCard {
  id?: string
  slug?: string
  cat: ProductCategory
  brand: string
  name: string
  desc: string
  price: number
  oldPrice?: number
  badge?: string
  badgeNew?: boolean
  bg: string
  imageUrl?: string
}

export interface LegacyUrun {
  id: string
  name: string
  brand: string
  category: ProductCategory
  desc: string
  price: number
  old_price: number | null
  badge: 'Yeni' | 'İndirim' | null
  image_url: string | null
  bg_gradient: string | null
}
