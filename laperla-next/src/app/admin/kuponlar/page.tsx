'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getSupabase } from '@/lib/supabase'

const couponSchema = z.object({
  code: z.string().min(2, 'Kod gerekli'),
  type: z.enum(['percentage', 'fixed']),
  value: z
    .string()
    .min(1, 'Değer gerekli')
    .transform((s) => Number(String(s).replace(',', '.')))
    .pipe(z.number().min(0.01)),
  min_order: z
    .string()
    .transform((s) => {
      if (!s.trim()) return null
      const n = Number(s.replace(',', '.'))
      if (!Number.isFinite(n) || n < 0) return null
      return n
    }),
  max_uses: z
    .string()
    .transform((s) => {
      if (!s.trim()) return null
      const n = parseInt(s, 10)
      if (!Number.isFinite(n) || n < 1) return null
      return n
    }),
  expires_at: z.string().optional(),
  is_active: z.boolean(),
})

type CouponFormValues = z.input<typeof couponSchema>
type CouponParsed = z.infer<typeof couponSchema>

type CouponRow = {
  id: string
  code: string
  type: string
  value: number
  min_order: number | null
  max_uses: number | null
  used_count: number
  expires_at: string | null
  is_active: boolean
  created_at: string
}

export default function AdminKuponlarPage() {
  const [rows, setRows] = useState<CouponRow[]>([])
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CouponFormValues, unknown, CouponParsed>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      type: 'percentage',
      is_active: true,
      code: '',
      value: '10',
      min_order: '',
      max_uses: '',
      expires_at: '',
    },
  })

  const load = () => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setRows((data as CouponRow[]) || [])
        setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  const onCreate = async (values: CouponParsed) => {
    setMsg('')
    const supabase = getSupabase()
    if (!supabase) return
    const code = values.code.trim().toUpperCase()
    const expires = values.expires_at?.trim() ? new Date(values.expires_at).toISOString() : null
    const { error } = await supabase.from('coupons').insert({
      code,
      type: values.type,
      value: values.value,
      min_order: values.min_order ?? null,
      max_uses: values.max_uses ?? null,
      expires_at: expires,
      is_active: values.is_active,
    })
    if (error) setMsg(error.message)
    else {
      setMsg('Kupon oluşturuldu.')
      reset({ type: 'percentage', is_active: true, code: '', value: '10', min_order: '', max_uses: '', expires_at: '' })
      load()
    }
  }

  const toggle = async (row: CouponRow) => {
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.from('coupons').update({ is_active: !row.is_active }).eq('id', row.id)
    load()
  }

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <>
      <h1 className="admin-title">Kuponlar</h1>

      {msg && (
        <div style={{ background: '#e8f5e9', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
          {msg}
        </div>
      )}

      <div style={{ background: '#fff', borderRadius: 12, padding: 20, marginBottom: 28, boxShadow: '0 2px 10px rgba(122,58,58,.06)', maxWidth: 520 }}>
        <h2 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a85a5a', marginBottom: 16 }}>Yeni kupon</h2>
        <form onSubmit={handleSubmit(onCreate)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input className="admin-input" placeholder="Kod (örn. LAPERLA10)" {...register('code')} />
          {errors.code && <span style={{ color: '#e05555', fontSize: 12 }}>{errors.code.message}</span>}
          <select className="admin-select" {...register('type')}>
            <option value="percentage">Yüzde indirim</option>
            <option value="fixed">Sabit TL</option>
          </select>
          <input className="admin-input" type="text" inputMode="decimal" placeholder="Değer (% veya TL)" {...register('value')} />
          {errors.value && <span style={{ color: '#e05555', fontSize: 12 }}>{errors.value.message}</span>}
          <input className="admin-input" type="number" step="0.01" placeholder="Min. sipariş (boş = yok)" {...register('min_order')} />
          <input className="admin-input" type="number" placeholder="Kullanım limiti (boş = sınırsız)" {...register('max_uses')} />
          <label style={{ fontSize: 12, color: '#a85a5a' }}>Bitiş tarihi</label>
          <input className="admin-input" type="datetime-local" {...register('expires_at')} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input type="checkbox" {...register('is_active')} />
            Aktif
          </label>
          <button type="submit" className="admin-btn admin-btn-gold" disabled={isSubmitting}>
            Oluştur
          </button>
        </form>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Kod</th>
              <th>Tür</th>
              <th>Değer</th>
              <th>Min.</th>
              <th>Kullanım</th>
              <th>Bitiş</th>
              <th>Durum</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.code}</strong>
                </td>
                <td>{r.type === 'percentage' ? '%' : 'TL'}</td>
                <td>{r.type === 'percentage' ? `%${r.value}` : `₺${Number(r.value).toLocaleString('tr-TR')}`}</td>
                <td>{r.min_order != null ? `₺${Number(r.min_order).toLocaleString('tr-TR')}` : '—'}</td>
                <td>
                  {r.used_count}
                  {r.max_uses != null ? ` / ${r.max_uses}` : ''}
                </td>
                <td style={{ fontSize: 12 }}>{r.expires_at ? new Date(r.expires_at).toLocaleString('tr-TR') : '—'}</td>
                <td>{r.is_active ? 'Aktif' : 'Pasif'}</td>
                <td>
                  <button type="button" className="admin-btn admin-btn-outline" style={{ padding: '4px 10px' }} onClick={() => toggle(r)}>
                    {r.is_active ? 'Kapat' : 'Aç'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
