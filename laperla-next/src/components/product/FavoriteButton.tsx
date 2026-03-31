'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useFavoritesRefresh } from '@/context/FavoritesContext'

type Props = {
  productId: string
  className?: string
  size?: number
}

export default function FavoriteButton({ productId, className = '', size = 22 }: Props) {
  const { user } = useAuth()
  const router = useRouter()
  const refreshFavorites = useFavoritesRefresh()
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user || !productId) return
    const supabase = getSupabase()
    if (!supabase) return
    supabase
      .from('favorites')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', productId)
      .maybeSingle()
      .then(({ data }) => setIsFavorite(!!data))
  }, [user, productId])

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) {
      router.push('/giris?redirect=' + encodeURIComponent(window.location.pathname))
      return
    }
    if (!productId) return
    setLoading(true)
    const supabase = getSupabase()
    if (!supabase) return
    try {
      if (isFavorite) {
        const { error } = await supabase.from('favorites').delete().eq('user_id', user.id).eq('product_id', productId)
        if (error) throw error
        setIsFavorite(false)
      } else {
        await supabase.from('profiles').upsert(
          { id: user.id, full_name: user.user_metadata?.full_name ?? user.email?.split('@')[0], updated_at: new Date().toISOString() },
          { onConflict: 'id' }
        )
        const { error } = await supabase.from('favorites').insert({ user_id: user.id, product_id: productId })
        if (error) throw error
        setIsFavorite(true)
      }
      refreshFavorites()
    } catch (err) {
      console.error('Favori hatası:', err)
      alert('İşlem başarısız. Lütfen tekrar deneyin.')
    } finally {
      setLoading(false)
    }
  }

  if (!productId) return null

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={className}
      aria-label={isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
      style={{
        background: 'none',
        border: 'none',
        cursor: loading ? 'wait' : 'pointer',
        padding: 6,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 50,
        transition: 'background .2s',
      }}
      onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,.6)' }}
      onMouseOut={(e) => { e.currentTarget.style.background = 'none' }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill={isFavorite ? 'var(--rose-dark)' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  )
}
