'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

type ProductSummary = {
  id: string
  name: string
  slug: string
  price: number
  old_price: number | null
  image_url: string | null
}

type FavoriteWithProduct = {
  id: string
  product_id: string
  created_at: string
  products: ProductSummary | null
}

function normalizeFavoritesRow(row: {
  id: string
  product_id: string
  created_at: string
  products: ProductSummary | ProductSummary[] | null
}): FavoriteWithProduct {
  const p = row.products
  const product = p == null ? null : Array.isArray(p) ? (p[0] ?? null) : p
  return { id: row.id, product_id: row.product_id, created_at: row.created_at, products: product }
}

export default function FavorilerimPage() {
  const { user } = useAuth()
  const [favorites, setFavorites] = useState<FavoriteWithProduct[]>([])
  const [loading, setLoading] = useState(true)

  const fetchFavorites = async () => {
    const supabase = getSupabase()
    if (!supabase || !user) return
    const { data } = await supabase
      .from('favorites')
      .select(`
        id, product_id, created_at,
        products(id, name, slug, price, old_price, image_url)
      `)
      .order('created_at', { ascending: false })
    setFavorites((data ?? []).map(normalizeFavoritesRow))
  }

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    fetchFavorites().finally(() => setLoading(false))
  }, [user])

  useEffect(() => {
    const handler = () => fetchFavorites()
    window.addEventListener('favorites-changed', handler)
    return () => window.removeEventListener('favorites-changed', handler)
  }, [user])

  const removeFavorite = async (favId: string) => {
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.from('favorites').delete().eq('id', favId)
    fetchFavorites()
  }

  return (
    <div className="dash-inner">
      <h1 className="dash-title">Favorilerim</h1>
      <p style={{ color: 'var(--brown-mid)', marginBottom: 24 }}>
        Beğendiğiniz ürünleri buradan takip edebilirsiniz.
      </p>

      {loading ? (
        <div className="loading-wrap">
          <div className="loading-spinner" />
        </div>
      ) : favorites.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--brown-mid)', background: 'var(--white)', borderRadius: 12, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
          <p style={{ marginBottom: 16 }}>Henüz favori ürününüz yok.</p>
          <Link href="/" className="auth-link">Ürünlere göz atın →</Link>
        </div>
      ) : (
        <div className="pgrid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
          {favorites.map((fav) => {
            const p = fav.products
            if (!p) return null
            return (
              <div key={fav.id} className="pcard" style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => removeFavorite(fav.id)}
                  className="cart-remove"
                  style={{ position: 'absolute', top: 8, right: 8, zIndex: 2, background: 'rgba(255,255,255,.9)', borderRadius: 50, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  aria-label="Favorilerden çıkar"
                >
                  ✕
                </button>
                <Link href="/urunler">
                  <div className="pcard-img-wrap">
                    {p.image_url ? (
                      <Image src={p.image_url} alt={p.name} width={200} height={200} className="pcard-img" />
                    ) : (
                      <div className="pcard-img" style={{ background: 'var(--rose-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>🧣</div>
                    )}
                  </div>
                  <div className="pcard-body">
                    <span className="pcard-name">{p.name}</span>
                    <div className="pcard-price-wrap">
                      <span className="pcard-price">₺{Number(p.price).toLocaleString('tr-TR')}</span>
                      {p.old_price && <span className="pcard-old">₺{Number(p.old_price).toLocaleString('tr-TR')}</span>}
                    </div>
                  </div>
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
