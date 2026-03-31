'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts'
import { getSupabase } from '@/lib/supabase'

const PIE_COLORS = ['#c47878', '#c9a84c', '#e09c9b', '#7a3a3a', '#f5c4c4']

type OrderRow = {
  id: string
  order_number: string
  status: string
  total: number
  created_at: string
  user_id: string | null
  customer_email: string | null
  profiles: { full_name: string | null } | null
}

function profileName(raw: unknown): { full_name: string | null } | null {
  if (!raw) return null
  const row = Array.isArray(raw) ? raw[0] : raw
  if (!row || typeof row !== 'object') return null
  const o = row as { full_name?: string | null }
  return { full_name: o.full_name ?? null }
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [products, setProducts] = useState<
    { id: string; name: string; stock: number; category: string; stock_alert_below: number | null }[]
  >([])
  const [items, setItems] = useState<{ product_id: string | null; quantity: number; subtotal: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    Promise.all([
      supabase
        .from('orders')
        .select('id, order_number, status, total, created_at, user_id, customer_email, profiles(full_name)')
        .order('created_at', { ascending: false })
        .limit(500),
      supabase.from('products').select('id, name, stock, category, stock_alert_below').order('name'),
      supabase.from('order_items').select('product_id, quantity, subtotal').limit(3000),
    ]).then(([o, p, i]) => {
      const raw = (o.data as Record<string, unknown>[] | null) || []
      setOrders(
        raw.map((r) => ({
          id: String(r.id),
          order_number: String(r.order_number),
          status: String(r.status),
          total: Number(r.total),
          created_at: String(r.created_at),
          user_id: (r.user_id as string | null) ?? null,
          customer_email: (r.customer_email as string | null) ?? null,
          profiles: profileName(r.profiles),
        }))
      )
      setProducts((p.data as typeof products) || [])
      setItems((i.data as typeof items) || [])
      setLoading(false)
    })
  }, [])

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const stats = useMemo(() => {
    const todaySales = orders
      .filter((o) => o.created_at.startsWith(todayStr) && o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total), 0)
    const pending = orders.filter((o) => o.status === 'pending').length
    const customers = new Set(orders.map((o) => o.user_id).filter(Boolean)).size
    return {
      todaySales,
      pending,
      customers,
    }
  }, [orders, products, todayStr])

  const lineData = useMemo(() => {
    const days = 30
    const map = new Map<string, number>()
    const now = new Date()
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      map.set(d.toISOString().slice(0, 10), 0)
    }
    const cutoff = new Date(now)
    cutoff.setDate(cutoff.getDate() - days)
    for (const o of orders) {
      if (o.status === 'cancelled') continue
      const day = o.created_at.slice(0, 10)
      if (!map.has(day)) continue
      map.set(day, (map.get(day) || 0) + Number(o.total))
    }
    return Array.from(map.entries()).map(([date, total]) => ({
      date: date.slice(5),
      total: Math.round(total),
    }))
  }, [orders])

  const pieData = useMemo(() => {
    const byCat: Record<string, number> = {}
    const pidToCat = new Map(products.map((p) => [p.id, p.category]))
    for (const it of items) {
      if (!it.product_id) continue
      const c = pidToCat.get(it.product_id) || 'diger'
      byCat[c] = (byCat[c] || 0) + Number(it.subtotal)
    }
    return Object.entries(byCat).map(([name, value]) => ({ name, value: Math.round(value) }))
  }, [items, products])

  const topProducts = useMemo(() => {
    const qty: Record<string, number> = {}
    for (const it of items) {
      if (!it.product_id) continue
      qty[it.product_id] = (qty[it.product_id] || 0) + it.quantity
    }
    const names = new Map(products.map((p) => [p.id, p.name]))
    return Object.entries(qty)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, q]) => ({ name: names.get(id) || id.slice(0, 8), adet: q }))
  }, [items, products])

  const lowStock = useMemo(() => {
    const below = (p: (typeof products)[0]) => p.stock_alert_below ?? 3
    return products
      .filter((p) => p.stock === 0 || (p.stock > 0 && p.stock <= below(p)))
      .slice(0, 12)
  }, [products])

  const recent = orders.slice(0, 10)

  if (loading) {
    return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>
  }

  return (
    <>
      <h1 className="admin-title">Dashboard</h1>

      <div className="admin-cards">
        <div className="admin-card">
          <div className="admin-card-label">Bugünkü satış</div>
          <div className="admin-card-value">₺{stats.todaySales.toLocaleString('tr-TR')}</div>
        </div>
        <div className="admin-card">
          <div className="admin-card-label">Bekleyen sipariş</div>
          <div className="admin-card-value">{stats.pending}</div>
        </div>
        <div className="admin-card">
          <div className="admin-card-label">Sipariş veren müşteri</div>
          <div className="admin-card-value">{stats.customers}</div>
        </div>
        <div className="admin-card">
          <div className="admin-card-label">Ürün (kayıtlı)</div>
          <div className="admin-card-value">{products.length}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, marginBottom: 28 }}>
        <div style={{ background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 2px 10px rgba(122,58,58,.06)', minHeight: 280 }}>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Son 30 gün satış</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={lineData}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => (typeof v === 'number' ? `₺${v.toLocaleString('tr-TR')}` : '')} />
              <Line type="monotone" dataKey="total" stroke="#c47878" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div style={{ background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 2px 10px rgba(122,58,58,.06)', minHeight: 280 }}>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Kategori (sipariş kalemi cirosu)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => (typeof v === 'number' ? `₺${v.toLocaleString('tr-TR')}` : '')} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div style={{ background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 2px 10px rgba(122,58,58,.06)', minHeight: 280 }}>
          <h3 style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>En çok satılan 5 ürün</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topProducts} layout="vertical" margin={{ left: 8 }}>
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="adet" fill="#c9a84c" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div style={{ background: '#fff3cd', border: '1px solid #e09c9b', borderRadius: 12, padding: 14, marginBottom: 24, fontSize: 13 }}>
          <strong>Düşük stok:</strong>{' '}
          {lowStock.map((p) => (
            <Link key={p.id} href={`/admin/urunler/${p.id}`} style={{ marginRight: 12, color: '#7a3a3a' }}>
              {p.name} ({p.stock})
            </Link>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <Link href="/admin/urunler/yeni" className="admin-btn admin-btn-gold">
          + Ürün ekle
        </Link>
        <Link href="/admin/siparisler" className="admin-btn admin-btn-outline">
          Tüm siparişler
        </Link>
      </div>

      <h2 style={{ fontSize: 14, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Son siparişler</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Müşteri</th>
              <th>Tutar</th>
              <th>Durum</th>
              <th>Tarih</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.id}>
                <td>{o.order_number}</td>
                <td>{o.profiles?.full_name || o.customer_email || '—'}</td>
                <td>₺{Number(o.total).toLocaleString('tr-TR')}</td>
                <td>{o.status}</td>
                <td style={{ fontSize: 12 }}>{new Date(o.created_at).toLocaleString('tr-TR')}</td>
                <td>
                  <Link href={`/admin/siparisler/${o.id}`} className="admin-btn admin-btn-outline" style={{ padding: '4px 10px' }}>
                    Aç
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
