'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { getSupabase } from '@/lib/supabase'

type Row = {
  id: string
  name: string
  brand: string | null
  category: string
  price: number
  stock: number
  is_active: boolean | null
  slug: string
  image_url: string | null
}

const CAT_LABEL: Record<string, string> = {
  esarp: 'Eşarp',
  canta: 'Çanta',
  taki: 'Takı',
  aksesuar: 'Aksesuar',
}

export default function AdminUrunlerPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('all')
  const [showInactive, setShowInactive] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = () => {
    const supabase = getSupabase()
    if (!supabase) return
    supabase
      .from('products')
      .select('id, name, brand, category, price, stock, is_active, slug, image_url')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        setRows((data as Row[]) || [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (!showInactive && r.is_active === false) return false
      if (cat !== 'all' && r.category !== cat) return false
      if (q.trim()) {
        const s = `${r.name} ${r.brand || ''} ${r.slug}`.toLowerCase()
        if (!s.includes(q.trim().toLowerCase())) return false
      }
      return true
    })
  }, [rows, q, cat, showInactive])

  const deactivate = async (id: string) => {
    if (!confirm('Ürün pasif yapılsın mı?')) return
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.from('products').update({ is_active: false, updated_at: new Date().toISOString() }).eq('id', id)
    load()
  }

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <h1 className="admin-title" style={{ margin: 0 }}>
          Ürünler
        </h1>
        <Link href="/admin/urunler/yeni" className="admin-btn admin-btn-gold">
          + Yeni ürün
        </Link>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <input className="admin-input" style={{ maxWidth: 220 }} placeholder="Ara…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="admin-select" style={{ maxWidth: 160 }} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">Tüm kategoriler</option>
          <option value="esarp">Eşarp</option>
          <option value="canta">Çanta</option>
          <option value="taki">Takı</option>
          <option value="aksesuar">Aksesuar</option>
        </select>
        <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Pasifleri göster
        </label>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th></th>
              <th>Ürün</th>
              <th>Marka</th>
              <th>Kategori</th>
              <th>Fiyat</th>
              <th>Stok</th>
              <th>Durum</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td style={{ width: 56 }}>
                  {r.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image_url} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />
                  ) : (
                    <span style={{ fontSize: 20 }}>📦</span>
                  )}
                </td>
                <td>
                  <strong>{r.name}</strong>
                  <div style={{ fontSize: 11, color: '#a85a5a' }}>{r.slug}</div>
                </td>
                <td>{r.brand || '—'}</td>
                <td>{CAT_LABEL[r.category] || r.category}</td>
                <td>₺{Number(r.price).toLocaleString('tr-TR')}</td>
                <td>{r.stock}</td>
                <td>{r.is_active === false ? <span style={{ color: '#e05555' }}>Pasif</span> : 'Aktif'}</td>
                <td>
                  <Link href={`/admin/urunler/${r.id}`} className="admin-btn admin-btn-outline" style={{ padding: '4px 10px', marginRight: 6 }}>
                    Düzenle
                  </Link>
                  {r.is_active !== false && (
                    <button type="button" className="admin-btn admin-btn-danger" style={{ padding: '4px 10px' }} onClick={() => deactivate(r.id)}>
                      Pasif
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
