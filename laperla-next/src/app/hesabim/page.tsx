'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { getSupabase } from '@/lib/supabase'

export default function HesabimPage() {
  const { user } = useAuth()
  const [orderCount, setOrderCount] = useState<number | null>(null)
  const [favoriteCount, setFavoriteCount] = useState<number | null>(null)
  const [pendingCount, setPendingCount] = useState<number | null>(null)

  const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Kullanıcı'

  const fetchCounts = useCallback(async () => {
    const supabase = getSupabase()
    if (!supabase || !user) return
    const [orders, favorites, pending] = await Promise.all([
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('favorites').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ])
    setOrderCount(orders.count ?? 0)
    setFavoriteCount(favorites.count ?? 0)
    setPendingCount(pending.count ?? 0)
  }, [user])

  useEffect(() => {
    fetchCounts()
  }, [fetchCounts])

  useEffect(() => {
    const handler = () => fetchCounts()
    window.addEventListener('favorites-changed', handler)
    return () => window.removeEventListener('favorites-changed', handler)
  }, [fetchCounts])

  return (
    <div className="dash-inner">
      <h1 className="dash-title">Hoş geldin, {name}</h1>
      <p style={{ color: 'var(--brown-mid)', marginBottom: 32 }}>
        Hesabının özeti aşağıda.
      </p>
      <div className="dash-cards">
        <Link href="/hesabim/siparislerim" className="dash-card dash-card-link">
          <span className="dash-card-num">{orderCount ?? '—'}</span>
          <span className="dash-card-label">Toplam Sipariş</span>
        </Link>
        <Link href="/hesabim/favorilerim" className="dash-card dash-card-link">
          <span className="dash-card-num">{favoriteCount ?? '—'}</span>
          <span className="dash-card-label">Favori Ürün</span>
        </Link>
        <Link href="/hesabim/siparislerim?status=pending" className="dash-card dash-card-link">
          <span className="dash-card-num">{pendingCount ?? '—'}</span>
          <span className="dash-card-label">Bekleyen Sipariş</span>
        </Link>
      </div>
    </div>
  )
}
