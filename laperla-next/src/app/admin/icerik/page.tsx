'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getSupabase } from '@/lib/supabase'

const schema = z.object({
  announcement: z.string(),
  hero_tag: z.string(),
  hero_title: z.string(),
  hero_title_em: z.string(),
  hero_sub: z.string(),
  stat_products: z.string(),
  stat_years: z.string(),
  stat_customers: z.string(),
  store_address: z.string(),
  store_hours: z.string(),
  store_phone: z.string(),
  instagram_user: z.string(),
  whatsapp_e164: z.string(),
})

type FormValues = z.infer<typeof schema>

export default function AdminIcerikPage() {
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }
    supabase
      .from('site_content')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          setMsg(error.message + ' — `npm run db:apply-asama5` ile site_content tablosunu oluşturun.')
          setLoading(false)
          return
        }
        if (data) {
          const d = data as Record<string, string>
          reset({
            announcement: d.announcement ?? '',
            hero_tag: d.hero_tag ?? '',
            hero_title: d.hero_title ?? '',
            hero_title_em: d.hero_title_em ?? '',
            hero_sub: d.hero_sub ?? '',
            stat_products: d.stat_products ?? '',
            stat_years: d.stat_years ?? '',
            stat_customers: d.stat_customers ?? '',
            store_address: d.store_address ?? '',
            store_hours: d.store_hours ?? '',
            store_phone: d.store_phone ?? '',
            instagram_user: d.instagram_user ?? '',
            whatsapp_e164: d.whatsapp_e164 ?? '',
          })
        }
        setLoading(false)
      })
  }, [reset])

  const onSubmit = async (values: FormValues) => {
    setMsg('')
    const supabase = getSupabase()
    if (!supabase) return
    const { error } = await supabase
      .from('site_content')
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq('id', 1)
    if (error) setMsg(error.message)
    else setMsg('Kaydedildi.')
  }

  if (loading) return <p style={{ color: '#a85a5a' }}>Yükleniyor…</p>

  return (
    <>
      <h1 className="admin-title">Site içeriği</h1>
      <p style={{ fontSize: 13, color: '#a85a5a', marginBottom: 20 }}>Ana sayfa duyurusu, hero metinleri, istatistikler ve mağaza / sosyal bilgileri.</p>
      {msg && (
        <div
          style={{
            background: msg.includes('Kaydedildi') ? '#e8f5e9' : '#fde8e8',
            padding: 12,
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          {msg}
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Duyuru çubuğu</label>
        <textarea className="admin-input" rows={2} {...register('announcement')} />

        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Hero — etiket</label>
        <input className="admin-input" {...register('hero_tag')} />
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Hero — başlık 1</label>
        <input className="admin-input" {...register('hero_title')} />
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Hero — vurgulu kelime</label>
        <input className="admin-input" {...register('hero_title_em')} />
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Hero — alt metin</label>
        <textarea className="admin-input" rows={2} {...register('hero_sub')} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11, color: '#a85a5a' }}>İstatistik ürün</label>
            <input className="admin-input" {...register('stat_products')} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#a85a5a' }}>İstatistik yıl</label>
            <input className="admin-input" {...register('stat_years')} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: '#a85a5a' }}>İstatistik müşteri</label>
            <input className="admin-input" {...register('stat_customers')} />
          </div>
        </div>

        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Mağaza adresi</label>
        <textarea className="admin-input" rows={2} {...register('store_address')} />
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Çalışma saatleri</label>
        <input className="admin-input" {...register('store_hours')} />
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Mağaza telefonu</label>
        <input className="admin-input" {...register('store_phone')} />

        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>Instagram kullanıcı adı</label>
        <input className="admin-input" placeholder="laperla_esarp" {...register('instagram_user')} />
        <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#a85a5a' }}>WhatsApp (E.164, ülke kodu ile)</label>
        <input className="admin-input" placeholder="905551234567" {...register('whatsapp_e164')} />

        <button type="submit" className="admin-btn admin-btn-gold" disabled={isSubmitting} style={{ alignSelf: 'flex-start' }}>
          {isSubmitting ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </form>
    </>
  )
}
