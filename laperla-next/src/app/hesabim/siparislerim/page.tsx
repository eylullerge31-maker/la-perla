'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

const STATUS_LABELS: Record<string, string> = {
  pending: 'Beklemede',
  confirmed: 'Onaylandı',
  preparing: 'Hazırlanıyor',
  shipped: 'Kargoya Verildi',
  delivered: 'Teslim Edildi',
  cancelled: 'İptal',
}

type Order = {
  id: string
  order_number: string
  status: string
  total: number
  created_at: string
  order_items?: { product_name: string; quantity: number; subtotal: number }[]
}

export default function SiparislerimPage() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const statusFilter = searchParams.get('status') || ''
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !user) {
      setLoading(false)
      return
    }
    const fetchOrders = async () => {
      let q = supabase
        .from('orders')
        .select(`
          id, order_number, status, total, created_at,
          order_items(product_name, quantity, subtotal)
        `)
        .order('created_at', { ascending: false })
      if (statusFilter) q = q.eq('status', statusFilter)
      const { data } = await q
      setOrders((data as Order[]) || [])
      setLoading(false)
    }
    fetchOrders()
  }, [user, statusFilter])

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="dash-inner">
      <h1 className="dash-title">Siparişlerim</h1>
      <p style={{ color: 'var(--brown-mid)', marginBottom: 24 }}>
        Tüm siparişlerinizi buradan takip edebilirsiniz.
      </p>

      {statusFilter && (
        <p style={{ fontSize: 13, color: 'var(--rose-dark)', marginBottom: 16 }}>
          Filtre: {STATUS_LABELS[statusFilter] || statusFilter}
        </p>
      )}

      {loading ? (
        <div className="loading-wrap">
          <div className="loading-spinner" />
        </div>
      ) : orders.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--brown-mid)', background: 'var(--white)', borderRadius: 12, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
          <p style={{ marginBottom: 8 }}>Henüz siparişiniz bulunmuyor.</p>
          <a href="/" className="auth-link">Alışverişe başla →</a>
        </div>
      ) : (
        <div className="order-list">
          {orders.map((o) => (
            <Link key={o.id} href={`/hesabim/siparislerim/${o.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="order-card order-card-clickable">
              <div className="order-card-head">
                <div>
                  <strong>#{o.order_number}</strong>
                  <span className="order-date">{formatDate(o.created_at)}</span>
                </div>
                <span className={`order-status order-status-${o.status}`}>
                  {STATUS_LABELS[o.status] || o.status}
                </span>
              </div>
              {o.order_items && o.order_items.length > 0 && (
                <ul className="order-items-preview">
                  {o.order_items.slice(0, 3).map((item, i) => (
                    <li key={i}>
                      {item.product_name} × {item.quantity}
                    </li>
                  ))}
                  {o.order_items.length > 3 && (
                    <li>+{o.order_items.length - 3} ürün daha</li>
                  )}
                </ul>
              )}
              <div className="order-card-foot">
                <span className="order-total">Toplam: ₺{Number(o.total).toLocaleString('tr-TR')}</span>
              </div>
            </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
