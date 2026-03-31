'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { slugify } from '@/lib/slugify'
import { productFormSchema, type ProductFormInput, type ProductFormValues } from '@/lib/admin/product-schema'

type ImgRow = { id: string; url: string; is_primary: boolean | null; sort_order: number | null }

function toApiBody(values: ProductFormValues): Record<string, unknown> {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    brand: values.brand?.trim() || '',
    description: values.description?.trim() || '',
    price: values.price,
    old_price: values.old_price != null ? String(values.old_price) : '',
    category: values.category,
    badge: values.badge ?? '',
    stock: values.stock,
    is_active: values.is_active,
    is_featured: values.is_featured,
    bg_gradient: values.bg_gradient?.trim() || '',
  }
}

async function parseApiError(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { error?: string | Record<string, unknown> }
    if (typeof j.error === 'string') return j.error
    if (j.error && typeof j.error === 'object') return JSON.stringify(j.error)
  } catch {
    /* ignore */
  }
  return res.statusText || 'İstek başarısız'
}

export default function ProductEditor({ productId }: { productId?: string }) {
  const router = useRouter()
  const [images, setImages] = useState<ImgRow[]>([])
  const [files, setFiles] = useState<FileList | null>(null)
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(!!productId)

  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      slug: '',
      brand: '',
      description: '',
      price: 0,
      old_price: '',
      category: 'esarp',
      badge: '',
      stock: 0,
      is_active: true,
      is_featured: false,
      bg_gradient: '',
    },
  })

  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitting } } = form
  const nameWatch = watch('name')

  useEffect(() => {
    if (!productId) return
    const supabase = getSupabase()
    if (!supabase) return
    supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setMsg(error?.message || 'Ürün yok')
          setLoading(false)
          return
        }
        const p = data as Record<string, unknown>
        const b = String(p.badge || '')
        const badge: ProductFormInput['badge'] = b === 'Yeni' || b === 'İndirim' ? b : ''
        reset({
          name: String(p.name),
          slug: String(p.slug),
          brand: (p.brand as string) || '',
          description: (p.description as string) || '',
          price: Number(p.price),
          old_price: p.old_price != null ? String(Number(p.old_price)) : '',
          category: p.category as ProductFormInput['category'],
          badge,
          stock: Number(p.stock ?? 0),
          is_active: !!p.is_active,
          is_featured: !!p.is_featured,
          bg_gradient: (p.bg_gradient as string) || '',
        })
        setLoading(false)
      })
    supabase
      .from('product_images')
      .select('id, url, is_primary, sort_order')
      .eq('product_id', productId)
      .order('sort_order', { ascending: true })
      .then(({ data }) => setImages((data as ImgRow[]) || []))
  }, [productId, reset])

  useEffect(() => {
    if (productId) return
    const s = slugify(nameWatch || '')
    if (s) setValue('slug', s)
  }, [nameWatch, productId, setValue])

  const uploadNewImages = async (pid: string) => {
    if (!files?.length) {
      setFiles(null)
      return
    }
    const fd = new FormData()
    fd.set('existingImageCount', String(images.length))
    for (const f of Array.from(files)) fd.append('file', f)

    const res = await fetch(`/api/admin/products/${pid}/images`, { method: 'POST', body: fd })
    if (!res.ok) {
      setMsg(await parseApiError(res))
      setFiles(null)
      return
    }
    const j = (await res.json()) as { images?: ImgRow[] }
    setImages(j.images || [])
    setFiles(null)
  }

  const removeImage = async (row: ImgRow) => {
    if (!productId) return
    const res = await fetch(`/api/admin/products/${productId}/images?rowId=${encodeURIComponent(row.id)}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      setMsg(await parseApiError(res))
      return
    }
    const j = (await res.json()) as { images?: ImgRow[] }
    setImages(j.images || [])
  }

  const onSubmit = async (values: ProductFormValues) => {
    setMsg('')
    const body = toApiBody(values)

    if (productId) {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        setMsg(await parseApiError(res))
        return
      }
      await uploadNewImages(productId)
      setMsg('Kaydedildi.')
      return
    }

    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      setMsg(await parseApiError(res))
      return
    }
    const j = (await res.json()) as { id?: string }
    const pid = j.id
    if (!pid) {
      setMsg('Ürün oluşturulamadı')
      return
    }
    await uploadNewImages(pid)
    router.replace(`/admin/urunler/${pid}`)
  }

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {msg && (
        <div style={{ background: '#fde8e8', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
          {msg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="admin-field">
          <label>Ürün adı</label>
          <input className="admin-input" {...register('name')} />
          {errors.name && <small style={{ color: '#e05555' }}>{errors.name.message}</small>}
        </div>
        <div className="admin-field">
          <label>Slug (URL)</label>
          <input className="admin-input" {...register('slug')} />
          {errors.slug && <small style={{ color: '#e05555' }}>{errors.slug.message}</small>}
        </div>
        <div className="admin-field">
          <label>Marka</label>
          <input className="admin-input" {...register('brand')} />
        </div>
        <div className="admin-field">
          <label>Kategori</label>
          <select className="admin-select" {...register('category')}>
            <option value="esarp">Eşarp</option>
            <option value="canta">Çanta</option>
            <option value="taki">Takı</option>
            <option value="aksesuar">Aksesuar</option>
          </select>
        </div>
        <div className="admin-field">
          <label>Fiyat (₺)</label>
          <input className="admin-input" type="number" step="0.01" {...register('price')} />
        </div>
        <div className="admin-field">
          <label>Eski fiyat (indirim)</label>
          <input className="admin-input" type="text" inputMode="decimal" placeholder="Boş = yok" {...register('old_price')} />
        </div>
        <div className="admin-field">
          <label>Stok</label>
          <input className="admin-input" type="number" {...register('stock')} />
        </div>
        <div className="admin-field">
          <label>Badge</label>
          <select className="admin-select" {...register('badge')}>
            <option value="">—</option>
            <option value="Yeni">Yeni</option>
            <option value="İndirim">İndirim</option>
          </select>
        </div>
      </div>

      <div className="admin-field">
        <label>Açıklama</label>
        <textarea className="admin-textarea" rows={4} {...register('description')} />
      </div>
      <div className="admin-field">
        <label>Arka plan gradient (CSS)</label>
        <input className="admin-input" {...register('bg_gradient')} placeholder="linear-gradient(...)" />
      </div>

      <div style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input type="checkbox" {...register('is_active')} /> Aktif
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input type="checkbox" {...register('is_featured')} /> Öne çıkar
        </label>
      </div>

      <div className="admin-field">
        <label>Fotoğraf ekle (çoklu)</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles(e.target.files)} />
        <small style={{ color: '#a85a5a' }}>Maks. 5MB önerilir. İlk yükleme birincil görsel olur.</small>
      </div>

      {images.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          {images.map((im) => (
            <div key={im.id} style={{ position: 'relative', width: 100, height: 100, borderRadius: 8, overflow: 'hidden', border: '1px solid #f5c4c4' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button type="button" onClick={() => removeImage(im)} style={{ position: 'absolute', top: 4, right: 4, background: '#e05555', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>
                Sil
              </button>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12 }}>
        <button type="submit" className="admin-btn admin-btn-gold" disabled={isSubmitting}>
          {isSubmitting ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
        <Link href="/admin/urunler" className="admin-btn admin-btn-outline">
          Listeye dön
        </Link>
      </div>
    </form>
  )
}
