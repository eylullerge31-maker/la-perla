'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { getSupabase } from '@/lib/supabase'

type Profile = {
  id: string
  full_name: string | null
  phone: string | null
  created_at: string
}

type OrderRow = {
  id: string
  order_number: string
  status: string
  total: number
  created_at: string
}

export default function AdminMusteriDetayPage() {
  const params = useParams()
  const id = params.id as string
  const [profile, setProfile] = useState<Profile | null>(null)
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    Promise.all([
      supabase.from('profiles').select('id, full_name, phone, created_at').eq('id', id).maybeSingle(),
      supabase
        .from('orders')
        .select('id, order_number, status, total, created_at')
        .eq('user_id', id)
        .order('created_at', { ascending: false }),
    ]).then(([p, o]) => {
      setProfile((p.data as Profile) || null)
      setOrders((o.data as OrderRow[]) || [])
      setLoading(false)
    })
  }, [id])

  const spent = useMemo(
    () => orders.filter((x) => x.status !== 'cancelled').reduce((s, x) => s + Number(x.total), 0),
    [orders]
  )

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>
  if (!profile) {
    return (
      <p>
        Müşteri bulunamadı. <Link href="/admin/musteriler">Listeye dön</Link>
      </p>
    )
  }

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Link href="/admin/musteriler" style={{ fontSize: 13, color: '#a85a5a' }}>
          ← Müşteriler
        </Link>
      </div>
      <h1 className="admin-title">{profile.full_name || 'Müşteri'}</h1>
      <div style={{ background: '#fff', borderRadius: 12, padding: 20, marginBottom: 24, boxShadow: '0 2px 10px rgba(122,58,58,.06)', maxWidth: 480 }}>
        <p style={{ margin: 0, fontSize: 13 }}>
          <strong>Telefon:</strong> {profile.phone || '—'}
        </p>
        <p style={{ margin: '8px 0 0', fontSize: 13 }}>
          <strong>Kayıt:</strong> {new Date(profile.created_at).toLocaleDateString('tr-TR')}
        </p>
        <p style={{ margin: '12px 0 0', fontSize: 15 }}>
          <strong>Toplam harcama (iptal hariç):</strong> ₺{spent.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>
      <h2 style={{ fontSize: 14, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 12 }}>Sipariş geçmişi</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Sipariş</th>
              <th>Tarih</th>
              <th>Tutar</th>
              <th>Durum</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.order_number}</td>
                <td style={{ fontSize: 12 }}>{new Date(o.created_at).toLocaleString('tr-TR')}</td>
                <td>₺{Number(o.total).toLocaleString('tr-TR')}</td>
                <td>{o.status}</td>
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
      {orders.length === 0 && <p style={{ color: '#a85a5a' }}>Henüz sipariş yok.</p>}
    </>
  )
}
