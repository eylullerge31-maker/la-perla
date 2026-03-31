'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { CARGO_COMPANY_OPTIONS, cargoTrackingUrl } from '@/lib/cargo'
import { getSupabase } from '@/lib/supabase'

const STATUS_OPTIONS = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'] as const
const RETURN_OPTIONS = ['', 'requested', 'approved', 'refused', 'refunded'] as const

type Item = {
  id: string
  product_name: string
  quantity: number
  price: number
  subtotal: number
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
  shipping_address: Record<string, unknown> | null
  cargo_company: string | null
  tracking_number: string | null
  notes: string | null
  created_at: string
  customer_email: string | null
  return_status: string | null
  return_note: string | null
  user_id: string | null
  profiles: { full_name: string | null; phone: string | null } | null
  order_items: Item[] | null
}

function pickProfile(raw: unknown): { full_name: string | null; phone: string | null } | null {
  if (!raw) return null
  const row = Array.isArray(raw) ? raw[0] : raw
  if (!row || typeof row !== 'object') return null
  const o = row as { full_name?: string | null; phone?: string | null }
  return { full_name: o.full_name ?? null, phone: o.phone ?? null }
}

function normalizeOrder(data: Record<string, unknown>): Order {
  const rawItems = data.order_items
  const itemsList: unknown[] = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
  const order_items: Item[] = itemsList.map((it) => {
    const x = it as Record<string, unknown>
    return {
      id: String(x.id),
      product_name: String(x.product_name),
      quantity: Number(x.quantity),
      price: Number(x.price),
      subtotal: Number(x.subtotal),
    }
  })
  return {
    id: String(data.id),
    order_number: String(data.order_number),
    status: String(data.status),
    total: Number(data.total),
    subtotal: Number(data.subtotal),
    shipping_cost: Number(data.shipping_cost),
    discount: Number(data.discount),
    payment_method: (data.payment_method as string | null) ?? null,
    shipping_address: (data.shipping_address as Record<string, unknown> | null) ?? null,
    cargo_company: (data.cargo_company as string | null) ?? null,
    tracking_number: (data.tracking_number as string | null) ?? null,
    notes: (data.notes as string | null) ?? null,
    created_at: String(data.created_at),
    customer_email: (data.customer_email as string | null) ?? null,
    return_status: (data.return_status as string | null) ?? null,
    return_note: (data.return_note as string | null) ?? null,
    user_id: (data.user_id as string | null) ?? null,
    profiles: pickProfile(data.profiles),
    order_items,
  }
}

export default function AdminSiparisDetayPage() {
  const params = useParams()
  const id = params.id as string
  const { session } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const [status, setStatus] = useState('')
  const [cargo, setCargo] = useState('Yurtiçi')
  const [track, setTrack] = useState('')
  const [ret, setRet] = useState('')

  const load = () => {
    const supabase = getSupabase()
    if (!supabase) return
    supabase
      .from('orders')
      .select(
        `id, order_number, status, total, subtotal, shipping_cost, discount, payment_method,
         shipping_address, cargo_company, tracking_number, notes, created_at, customer_email,
         return_status, return_note, user_id,
         profiles(full_name, phone),
         order_items(id, product_name, quantity, price, subtotal)`
      )
      .eq('id', id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setOrder(null)
          setLoading(false)
          return
        }
        const o = normalizeOrder(data as Record<string, unknown>)
        setOrder(o)
        setStatus(o.status)
        setCargo(o.cargo_company || 'Yurtiçi')
        setTrack(o.tracking_number || '')
        setRet(o.return_status || '')
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [id])

  const save = async (sendEmail: boolean) => {
    setMsg('')
    const supabase = getSupabase()
    if (!supabase || !session?.access_token) return
    setSaving(true)
    const { error } = await supabase
      .from('orders')
      .update({
        status,
        cargo_company: cargo,
        tracking_number: track.trim() || null,
        return_status: ret || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    setSaving(false)
    if (error) {
      setMsg(error.message)
      return
    }
    if (sendEmail) {
      const res = await fetch('/api/order/notify-shipped', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ orderId: id }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) setMsg(j.error || 'E-posta hatası')
      else setMsg(j.skipped ? `Kaydedildi. (${j.reason || 'E-posta atlandı'})` : 'Kaydedildi ve müşteriye kargo e-postası gönderildi.')
    } else {
      setMsg('Kaydedildi.')
    }
    load()
  }

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>
  if (!order) {
    return (
      <p>
        Sipariş bulunamadı. <Link href="/admin/siparisler">Listeye dön</Link>
      </p>
    )
  }

  const addr = order.shipping_address as Record<string, string> | null
  const trackUrl = cargoTrackingUrl(cargo, track)

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Link href="/admin/siparisler" style={{ fontSize: 13, color: '#a85a5a' }}>
          ← Siparişler
        </Link>
      </div>
      <h1 className="admin-title">Sipariş #{order.order_number}</h1>
      <p style={{ fontSize: 13, color: '#a85a5a', marginBottom: 20 }}>
        {new Date(order.created_at).toLocaleString('tr-TR')}
      </p>

      {msg && <div style={{ background: '#fde8e8', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>{msg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, marginBottom: 24 }}>
        <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(122,58,58,.06)' }}>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Müşteri</h3>
          <p style={{ margin: 0, fontWeight: 600 }}>{order.profiles?.full_name || '—'}</p>
          <p style={{ margin: '8px 0 0', fontSize: 13 }}>{order.customer_email || '—'}</p>
          <p style={{ margin: '4px 0 0', fontSize: 13 }}>{order.profiles?.phone || ''}</p>
        </div>
        <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(122,58,58,.06)' }}>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Durum</h3>
          <select className="admin-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', margin: '16px 0 8px' }}>İade durumu</h3>
          <select className="admin-select" value={ret} onChange={(e) => setRet(e.target.value)}>
            {RETURN_OPTIONS.map((s) => (
              <option key={s || 'empty'} value={s}>
                {s || '—'}
              </option>
            ))}
          </select>
          {order.return_note && <p style={{ fontSize: 12, marginTop: 8 }}>Not: {order.return_note}</p>}
        </div>
        <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 10px rgba(122,58,58,.06)' }}>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Kargo</h3>
          <select className="admin-select" value={cargo} onChange={(e) => setCargo(e.target.value)} style={{ marginBottom: 10 }}>
            {CARGO_COMPANY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input className="admin-input" placeholder="Takip no" value={track} onChange={(e) => setTrack(e.target.value)} />
          {trackUrl && (
            <a href={trackUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: 10, fontSize: 13, color: '#c9a84c' }}>
              Takip linki →
            </a>
          )}
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: 12, padding: 20, marginBottom: 20, boxShadow: '0 2px 10px rgba(122,58,58,.06)' }}>
        <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Teslimat adresi</h3>
        <p style={{ fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          {addr
            ? [addr.full_name, addr.phone, addr.full_address, addr.district, addr.city].filter(Boolean).join(', ')
            : '—'}
        </p>
      </div>

      <div className="admin-table-wrap" style={{ marginBottom: 20 }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Ürün</th>
              <th>Adet</th>
              <th>Birim</th>
              <th>Ara</th>
            </tr>
          </thead>
          <tbody>
            {(order.order_items || []).map((it) => (
              <tr key={it.id}>
                <td>{it.product_name}</td>
                <td>{it.quantity}</td>
                <td>₺{Number(it.price).toLocaleString('tr-TR')}</td>
                <td>₺{Number(it.subtotal).toLocaleString('tr-TR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ fontSize: 15, marginBottom: 20 }}>
        <div>Ara toplam: ₺{Number(order.subtotal).toLocaleString('tr-TR')}</div>
        <div>Kargo: ₺{Number(order.shipping_cost).toLocaleString('tr-TR')}</div>
        <div>
          <strong>Toplam: ₺{Number(order.total).toLocaleString('tr-TR')}</strong>
        </div>
        {order.payment_method && <div style={{ marginTop: 8, fontSize: 13 }}>Ödeme: {order.payment_method}</div>}
        {order.notes && <div style={{ marginTop: 8, fontSize: 13 }}>Not: {order.notes}</div>}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="admin-btn admin-btn-outline" disabled={saving} onClick={() => save(false)}>
          Kaydet
        </button>
        <button type="button" className="admin-btn admin-btn-gold" disabled={saving} onClick={() => save(true)}>
          Kaydet &amp; kargo e-postası
        </button>
      </div>
    </>
  )
}
