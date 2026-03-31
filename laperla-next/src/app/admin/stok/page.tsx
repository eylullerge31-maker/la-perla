'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { getSupabase } from '@/lib/supabase'

type Row = {
  id: string
  name: string
  stock: number
  stock_alert_below: number | null
  is_active: boolean
}

export default function AdminStokPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')

  const load = () => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    supabase
      .from('products')
      .select('id, name, stock, stock_alert_below, is_active')
      .order('name')
      .then(({ data, error }) => {
        if (error) setMsg(error.message)
        setRows((data as Row[]) || [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  const below = (r: Row) => r.stock_alert_below ?? 3
  const lowList = useMemo(
    () => rows.filter((r) => r.stock === 0 || (r.stock > 0 && r.stock <= below(r))),
    [rows]
  )

  const saveStock = async (id: string) => {
    setMsg('')
    const raw = editing[id]
    if (raw === undefined) return
    const n = parseInt(raw, 10)
    if (Number.isNaN(n) || n < 0) {
      setMsg('Geçerli bir stok girin')
      return
    }
    const supabase = getSupabase()
    if (!supabase) return
    const { error } = await supabase.from('products').update({ stock: n, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) setMsg(error.message)
    else {
      setEditing((e) => {
        const n = { ...e }
        delete n[id]
        return n
      })
      load()
    }
  }

  const saveAlert = async (id: string, value: string) => {
    setMsg('')
    const n = parseInt(value, 10)
    if (Number.isNaN(n) || n < 0) {
      setMsg('Uyarı eşiği 0 veya üzeri olmalı')
      return
    }
    const supabase = getSupabase()
    if (!supabase) return
    const { error } = await supabase.from('products').update({ stock_alert_below: n, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) setMsg(error.message)
    else load()
  }

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <>
      <h1 className="admin-title">Stok</h1>
      <p style={{ fontSize: 13, color: '#a85a5a', marginBottom: 16 }}>
        Stok ve ürün başına uyarı eşiği. Eşiğin altındaki veya sıfır stoklu ürünler listede vurgulanır.
      </p>
      {msg && <div style={{ background: '#fde8e8', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>{msg}</div>}

      {lowList.length > 0 && (
        <div style={{ background: '#fff3cd', border: '1px solid #e09c9b', borderRadius: 12, padding: 14, marginBottom: 20, fontSize: 13 }}>
          <strong>Düşük / tükendi:</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            {lowList.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/urunler/${r.id}`} style={{ color: '#7a3a3a' }}>
                  {r.name}
                </Link>{' '}
                — stok {r.stock} (eşik {below(r)})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Ürün</th>
              <th>Stok</th>
              <th>Uyarı eşiği</th>
              <th>Durum</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const low = r.stock === 0 || (r.stock > 0 && r.stock <= below(r))
              return (
                <tr key={r.id} style={low ? { background: '#fff8f0' } : undefined}>
                  <td>
                    <Link href={`/admin/urunler/${r.id}`} style={{ fontWeight: 600, color: '#7a3a3a' }}>
                      {r.name}
                    </Link>
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      style={{ width: 88 }}
                      value={editing[r.id] !== undefined ? editing[r.id] : String(r.stock)}
                      onChange={(e) => setEditing((x) => ({ ...x, [r.id]: e.target.value }))}
                    />
                    <button type="button" className="admin-btn admin-btn-outline" style={{ marginLeft: 8, padding: '4px 10px' }} onClick={() => saveStock(r.id)}>
                      Kaydet
                    </button>
                  </td>
                  <td>
                    <input
                      className="admin-input"
                      style={{ width: 72 }}
                      type="number"
                      min={0}
                      defaultValue={below(r)}
                      key={`${r.id}-${r.stock_alert_below}`}
                      onBlur={(e) => {
                        if (e.target.value !== String(below(r))) saveAlert(r.id, e.target.value)
                      }}
                    />
                  </td>
                  <td>{r.is_active ? 'Aktif' : 'Pasif'}</td>
                  <td>
                    <Link href={`/admin/urunler/${r.id}`} className="admin-btn admin-btn-outline" style={{ padding: '4px 10px' }}>
                      Düzenle
                    </Link>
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
