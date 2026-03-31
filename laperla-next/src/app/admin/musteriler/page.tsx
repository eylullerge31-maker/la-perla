'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { getSupabase } from '@/lib/supabase'

type OrderRow = {
  user_id: string | null
  customer_email: string | null
  total: number
  status: string
  profiles: { full_name: string | null; phone: string | null } | null
}

function pickProfile(raw: unknown): { full_name: string | null; phone: string | null } | null {
  if (!raw) return null
  const row = Array.isArray(raw) ? raw[0] : raw
  if (!row || typeof row !== 'object') return null
  const o = row as { full_name?: string | null; phone?: string | null }
  return { full_name: o.full_name ?? null, phone: o.phone ?? null }
}

type Agg = {
  key: string
  userId: string | null
  email: string | null
  name: string | null
  phone: string | null
  orders: number
  spent: number
}

function downloadCsv(rows: Agg[]) {
  const h = ['Ad', 'E-posta', 'Telefon', 'Sipariş', 'Toplam harcama']
  const lines = [h.join(';'), ...rows.map((r) => [r.name || '', r.email || '', r.phone || '', r.orders, r.spent.toFixed(2)].join(';'))]
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `musteriler-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function AdminMusterilerPage() {
  const [orders, setOrders] = useState<OrderRow[]>([])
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
      .select('user_id, customer_email, total, status, profiles(full_name, phone)')
      .order('created_at', { ascending: false })
      .limit(2000)
      .then(({ data }) => {
        const rows = (data as Record<string, unknown>[] | null) || []
        setOrders(
          rows.map((r) => ({
            user_id: (r.user_id as string | null) ?? null,
            customer_email: (r.customer_email as string | null) ?? null,
            total: Number(r.total),
            status: String(r.status),
            profiles: pickProfile(r.profiles),
          }))
        )
        setLoading(false)
      })
  }, [])

  const aggregated = useMemo(() => {
    const map = new Map<string, Agg>()
    for (const o of orders) {
      if (o.status === 'cancelled') continue
      const key = o.user_id || `guest:${(o.customer_email || '').toLowerCase()}`
      if (!key || key === 'guest:') continue
      const prev = map.get(key)
      const total = Number(o.total)
      const email = o.customer_email?.trim() || null
      const name = o.profiles?.full_name || null
      const phone = o.profiles?.phone || null
      if (!prev) {
        map.set(key, {
          key,
          userId: o.user_id,
          email,
          name,
          phone,
          orders: 1,
          spent: total,
        })
      } else {
        prev.orders += 1
        prev.spent += total
        if (!prev.email && email) prev.email = email
        if (!prev.name && name) prev.name = name
        if (!prev.phone && phone) prev.phone = phone
      }
    }
    return Array.from(map.values()).sort((a, b) => b.spent - a.spent)
  }, [orders])

  const filtered = useMemo(() => {
    if (!q.trim()) return aggregated
    const s = q.trim().toLowerCase()
    return aggregated.filter((r) => [r.name, r.email, r.phone].some((f) => f?.toLowerCase().includes(s)))
  }, [aggregated, q])

  const vipThreshold = useMemo(() => {
    if (aggregated.length === 0) return 0
    const top = Math.max(1, Math.ceil(aggregated.length * 0.1))
    return aggregated[top - 1]?.spent ?? 0
  }, [aggregated])

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <>
      <h1 className="admin-title">Müşteriler</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <input className="admin-input" style={{ maxWidth: 280 }} placeholder="Ad, e-posta veya telefon…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="admin-btn admin-btn-outline" onClick={() => downloadCsv(filtered)}>
          CSV indir
        </button>
      </div>
      <p style={{ fontSize: 12, color: '#a85a5a', marginBottom: 16 }}>
        VIP: en çok harcayan %10 (eşik ≈ ₺{vipThreshold.toLocaleString('tr-TR', { maximumFractionDigits: 0 })})
      </p>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Müşteri</th>
              <th>E-posta</th>
              <th>Telefon</th>
              <th>Sipariş</th>
              <th>Toplam</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const vip = r.spent >= vipThreshold && r.orders > 0
              return (
                <tr key={r.key}>
                  <td>
                    {vip && <span title="VIP">⭐ </span>}
                    {r.name || '—'}
                  </td>
                  <td>{r.email || '—'}</td>
                  <td>{r.phone || '—'}</td>
                  <td>{r.orders}</td>
                  <td>₺{r.spent.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td>
                    {r.userId ? (
                      <Link href={`/admin/musteriler/${r.userId}`} className="admin-btn admin-btn-outline" style={{ padding: '4px 10px' }}>
                        Detay
                      </Link>
                    ) : (
                      <span style={{ fontSize: 12, color: '#999' }}>Misafir</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
