'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { cargoTrackingUrl } from '@/lib/cargo'

const STATUS_LABELS: Record<string, string> = {
  pending: 'Beklemede',
  confirmed: 'Onaylandı',
  preparing: 'Hazırlanıyor',
  shipped: 'Kargoda',
  delivered: 'Teslim Edildi',
  cancelled: 'İptal',
}

const RETURN_LABELS: Record<string, string> = {
  requested: 'İade talebi alındı',
  approved: 'İade onaylandı',
  refused: 'İade reddedildi',
  refunded: 'Para iadesi yapıldı',
}

type OrderItem = {
  id: string
  product_name: string
  product_image: string | null
  brand: string | null
  price: number
  quantity: number
  subtotal: number
}

type ShippingAddress = {
  full_name?: string
  phone?: string
  city?: string
  district?: string
  neighborhood?: string
  full_address?: string
  postal_code?: string
}

type Order = {
  id: string
  order_number: string
  status: string
  total: number
  subtotal: number
  shipping_cost: number
  discount: number
  payment_method: string | null
  shipping_address: ShippingAddress | null
  cargo_company: string | null
  tracking_number: string | null
  notes: string | null
  created_at: string
  updated_at: string
  return_status: string | null
  return_note: string | null
  order_items: OrderItem[] | OrderItem | null
}

function normalizeItems(raw: Order['order_items']): OrderItem[] {
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  return [raw]
}

export default function SiparisDetayPage() {
  const params = useParams()
  const id = params.id as string
  const { user } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [returnNote, setReturnNote] = useState('')
  const [returnSubmitting, setReturnSubmitting] = useState(false)
  const [actionMsg, setActionMsg] = useState('')

  const fetchOrder = useCallback(async () => {
    const supabase = getSupabase()
    if (!supabase || !user || !id) return
    const { data, error: err } = await supabase
      .from('orders')
      .select(`
          id, order_number, status, total, subtotal, shipping_cost, discount,
          payment_method, shipping_address, cargo_company, tracking_number, notes,
          created_at, updated_at, return_status, return_note,
          order_items(id, product_name, product_image, brand, price, quantity, subtotal)
        `)
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
    if (err) {
      setError(err.message)
      setOrder(null)
      return
    }
    setOrder(data as Order)
  }, [user, id])

  useEffect(() => {
    if (!user || !id) {
      setLoading(false)
      return
    }
    fetchOrder().finally(() => setLoading(false))
  }, [user, id, fetchOrder])

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !user || !id) return
    const channel = supabase
      .channel(`order-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
        () => {
          fetchOrder()
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, id, fetchOrder])

  const handleCancel = async () => {
    if (!confirm('Bu siparişi iptal etmek istediğinize emin misiniz?')) return
    const supabase = getSupabase()
    if (!supabase) return
    setCancelling(true)
    setActionMsg('')
    const { error: rpcErr } = await supabase.rpc('cancel_own_order', { p_order_id: id })
    setCancelling(false)
    if (rpcErr) {
      setActionMsg(rpcErr.message)
      return
    }
    await fetchOrder()
    setActionMsg('Sipariş iptal edildi.')
  }

  const handleReturn = async () => {
    const supabase = getSupabase()
    if (!supabase) return
    setReturnSubmitting(true)
    setActionMsg('')
    const { error: rpcErr } = await supabase.rpc('request_order_return', {
      p_order_id: id,
      p_note: returnNote.trim() || 'İade talebi',
    })
    setReturnSubmitting(false)
    if (rpcErr) {
      setActionMsg(rpcErr.message)
      return
    }
    setReturnNote('')
    await fetchOrder()
    setActionMsg('İade talebiniz alındı.')
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

  const formatAddress = (a: ShippingAddress | null) => {
    if (!a) return '—'
    const parts = [a.full_name, a.phone, a.full_address, a.neighborhood, a.district, a.city, a.postal_code].filter(Boolean)
    return parts.join(', ') || '—'
  }

  if (loading) {
    return (
      <div className="dash-inner">
        <div className="loading-wrap">
          <div className="loading-spinner" />
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="dash-inner">
        <h1 className="dash-title">Sipariş Bulunamadı</h1>
        <p style={{ color: 'var(--brown-mid)', marginBottom: 24 }}>
          {error || 'Bu siparişe erişim yetkiniz yok veya sipariş mevcut değil.'}
        </p>
        <Link href="/hesabim/siparislerim" className="btn-gold" style={{ display: 'inline-block', textDecoration: 'none' }}>
          ← Siparişlerime Dön
        </Link>
      </div>
    )
  }

  const items = normalizeItems(order.order_items)
  const trackUrl = cargoTrackingUrl(order.cargo_company, order.tracking_number)
  const canCancel = order.status === 'pending'
  const canReturn =
    order.status === 'delivered' &&
    !order.return_status &&
    new Date(order.updated_at).getTime() >= Date.now() - 14 * 24 * 60 * 60 * 1000

  return (
    <div className="dash-inner">
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Link href="/hesabim/siparislerim" style={{ color: 'var(--brown-mid)', fontSize: 13, textDecoration: 'none' }}>
          ← Siparişlerim
        </Link>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
        <div>
          <h1 className="dash-title">Sipariş #{order.order_number}</h1>
          <span className="order-date" style={{ fontSize: 13, color: 'var(--brown-mid)' }}>
            {formatDate(order.created_at)}
          </span>
        </div>
        <span className={`order-status order-status-${order.status}`}>
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>

      {actionMsg && (
        <p style={{ fontSize: 13, color: 'var(--rose-dark)', marginBottom: 16 }}>{actionMsg}</p>
      )}

      {order.return_status && (
        <div style={{ background: 'var(--white)', padding: 14, borderRadius: 10, marginBottom: 20, fontSize: 13 }}>
          <strong>İade:</strong> {RETURN_LABELS[order.return_status] || order.return_status}
          {order.return_note && <p style={{ marginTop: 8 }}>{order.return_note}</p>}
        </div>
      )}

      <div className="order-detail-grid" style={{ display: 'grid', gap: 24 }}>
        <section className="order-detail-section" style={{ background: 'var(--white)', borderRadius: 12, padding: 24, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
          <h2 style={{ fontSize: 14, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Ürünler</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {items.map((item) => (
              <li
                key={item.id}
                style={{
                  display: 'flex',
                  gap: 16,
                  padding: '16px 0',
                  borderBottom: '1px solid var(--rose-pale)',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 8,
                    overflow: 'hidden',
                    flexShrink: 0,
                    background: 'var(--cream)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {item.product_image ? (
                    <Image src={item.product_image} alt={item.product_name} width={64} height={64} style={{ objectFit: 'cover' }} unoptimized />
                  ) : (
                    <span style={{ fontSize: 20, opacity: 0.5 }}>🛍</span>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: 'var(--brown)' }}>{item.product_name}</div>
                  {item.brand && <div style={{ fontSize: 11, color: 'var(--brown-mid)' }}>{item.brand}</div>}
                  <div style={{ fontSize: 12, color: 'var(--rose-dark)', marginTop: 4 }}>
                    {item.quantity} adet × ₺{Number(item.price).toLocaleString('tr-TR')} = ₺{Number(item.subtotal).toLocaleString('tr-TR')}
                  </div>
                </div>
                <div style={{ fontWeight: 600, color: 'var(--brown)' }}>₺{Number(item.subtotal).toLocaleString('tr-TR')}</div>
              </li>
            ))}
          </ul>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
          <section className="order-detail-section" style={{ background: 'var(--white)', borderRadius: 12, padding: 24, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
            <h2 style={{ fontSize: 14, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Teslimat Adresi</h2>
            <p style={{ fontSize: 13, color: 'var(--brown)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {formatAddress(order.shipping_address)}
            </p>
          </section>

          {(order.cargo_company || order.tracking_number) && (
            <section className="order-detail-section" style={{ background: 'var(--white)', borderRadius: 12, padding: 24, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
              <h2 style={{ fontSize: 14, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Kargo Bilgisi</h2>
              {order.cargo_company && <p style={{ fontSize: 13, marginBottom: 4 }}><strong>{order.cargo_company}</strong></p>}
              {order.tracking_number && (
                <p style={{ fontSize: 12, color: 'var(--brown-mid)' }}>Takip no: {order.tracking_number}</p>
              )}
              {trackUrl && (
                <a href={trackUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: 12, fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>
                  Kargo takibi →
                </a>
              )}
            </section>
          )}
        </div>

        <section className="order-detail-totals" style={{ background: 'var(--white)', borderRadius: 12, padding: 24, boxShadow: '0 2px 12px rgba(196,124,124,.08)', maxWidth: 320 }}>
          <h2 style={{ fontSize: 14, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Özet</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
            <span>Ara Toplam</span>
            <span>₺{Number(order.subtotal).toLocaleString('tr-TR')}</span>
          </div>
          {Number(order.shipping_cost) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span>Kargo</span>
              <span>₺{Number(order.shipping_cost).toLocaleString('tr-TR')}</span>
            </div>
          )}
          {Number(order.discount) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: 'var(--rose-dark)' }}>
              <span>İndirim</span>
              <span>-₺{Number(order.discount).toLocaleString('tr-TR')}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--rose-pale)', fontWeight: 700, fontSize: 15 }}>
            <span>Toplam</span>
            <span>₺{Number(order.total).toLocaleString('tr-TR')}</span>
          </div>
          {order.payment_method && (
            <p style={{ fontSize: 12, color: 'var(--brown-mid)', marginTop: 12 }}>Ödeme: {order.payment_method}</p>
          )}
        </section>
      </div>

      {order.notes && (
        <section style={{ marginTop: 24, background: 'var(--white)', borderRadius: 12, padding: 24, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
          <h2 style={{ fontSize: 14, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 8 }}>Sipariş Notu</h2>
          <p style={{ fontSize: 13, color: 'var(--brown)', lineHeight: 1.6 }}>{order.notes}</p>
        </section>
      )}

      <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {canCancel && (
          <div style={{ background: 'var(--white)', borderRadius: 12, padding: 20, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
            <p style={{ fontSize: 13, marginBottom: 12, color: 'var(--brown-mid)' }}>Beklemedeki siparişi iptal edebilirsiniz.</p>
            <button type="button" className="btn-out" disabled={cancelling} onClick={handleCancel} style={{ padding: '10px 20px' }}>
              {cancelling ? 'İptal…' : 'Siparişi iptal et'}
            </button>
          </div>
        )}

        {canReturn && (
          <div style={{ background: 'var(--white)', borderRadius: 12, padding: 20, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
            <h3 style={{ fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 10 }}>İade talebi</h3>
            <p style={{ fontSize: 12, color: 'var(--brown-mid)', marginBottom: 10 }}>Teslimattan sonraki 14 gün içinde talep oluşturabilirsiniz.</p>
            <textarea
              value={returnNote}
              onChange={(e) => setReturnNote(e.target.value)}
              placeholder="Kısa açıklama"
              rows={3}
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid var(--rose-pale)', marginBottom: 10, fontFamily: 'inherit' }}
            />
            <button type="button" className="btn-gold" disabled={returnSubmitting} onClick={handleReturn} style={{ padding: '10px 20px', border: 'none', cursor: 'pointer' }}>
              {returnSubmitting ? 'Gönderiliyor…' : 'İade talebi gönder'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
