'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { getSupabase } from '@/lib/supabase'

type OrderRow = {
  id: string
  order_number: string
  status: string
  total: number
  created_at: string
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

export default function AdminSiparislerListPage() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [status, setStatus] = useState<string>('all')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    supabase
      .from('orders')
      .select('id, order_number, status, total, created_at, customer_email, profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        const raw = (data as Record<string, unknown>[] | null) || []
        setOrders(
          raw.map((r) => ({
            id: String(r.id),
            order_number: String(r.order_number),
            status: String(r.status),
            total: Number(r.total),
            created_at: String(r.created_at),
            customer_email: (r.customer_email as string | null) ?? null,
            profiles: profileName(r.profiles),
          }))
        )
        setLoading(false)
      })
  }, [])

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false
      if (q.trim()) {
        const s = `${o.order_number} ${o.customer_email || ''} ${o.profiles?.full_name || ''}`.toLowerCase()
        if (!s.includes(q.trim().toLowerCase())) return false
      }
      return true
    })
  }, [orders, status, q])

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <>
      <h1 className="admin-title">Siparişler</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <input className="admin-input" style={{ maxWidth: 240 }} placeholder="Sipariş no / müşteri…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="admin-select" style={{ maxWidth: 200 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Tüm durumlar</option>
          <option value="pending">Beklemede</option>
          <option value="confirmed">Onaylandı</option>
          <option value="preparing">Hazırlanıyor</option>
          <option value="shipped">Kargoda</option>
          <option value="delivered">Teslim</option>
          <option value="cancelled">İptal</option>
        </select>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Sipariş</th>
              <th>Müşteri</th>
              <th>Tutar</th>
              <th>Durum</th>
              <th>Tarih</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id}>
                <td>
                  <strong>{o.order_number}</strong>
                </td>
                <td>{o.profiles?.full_name || o.customer_email || '—'}</td>
                <td>₺{Number(o.total).toLocaleString('tr-TR')}</td>
                <td>{o.status}</td>
                <td style={{ fontSize: 12 }}>{new Date(o.created_at).toLocaleString('tr-TR')}</td>
                <td>
                  <Link href={`/admin/siparisler/${o.id}`} className="admin-btn admin-btn-gold" style={{ padding: '6px 12px' }}>
                    Detay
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
