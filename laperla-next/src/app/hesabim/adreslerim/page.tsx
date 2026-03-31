'use client'

import { useEffect, useState } from 'react'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

type Address = {
  id: string
  title: string
  full_name: string
  phone: string
  city: string
  district: string
  neighborhood: string | null
  full_address: string
  postal_code: string | null
  is_default: boolean
}

const INITIAL = {
  title: '',
  full_name: '',
  phone: '',
  city: '',
  district: '',
  neighborhood: '',
  full_address: '',
  postal_code: '',
  is_default: false,
}

export default function AdreslerimPage() {
  const { user } = useAuth()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Address | null>(null)
  const [form, setForm] = useState(INITIAL)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const fetchAddresses = async () => {
    const supabase = getSupabase()
    if (!supabase || !user) return
    const { data } = await supabase.from('addresses').select('*').order('is_default', { ascending: false })
    setAddresses((data as Address[]) || [])
  }

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    fetchAddresses().finally(() => setLoading(false))
  }, [user])

  const resetForm = () => {
    setForm(INITIAL)
    setEditing(null)
    setShowForm(false)
    setError('')
  }

  const openEdit = (a: Address) => {
    setEditing(a)
    setForm({
      title: a.title,
      full_name: a.full_name,
      phone: a.phone,
      city: a.city,
      district: a.district,
      neighborhood: a.neighborhood || '',
      full_address: a.full_address,
      postal_code: a.postal_code || '',
      is_default: a.is_default,
    })
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.title?.trim() || !form.full_name?.trim() || !form.phone?.trim() || !form.city?.trim() || !form.district?.trim() || !form.full_address?.trim()) {
      setError('Lütfen zorunlu alanları doldurun.')
      return
    }
    const supabase = getSupabase()
    if (!supabase) return
    setSubmitting(true)
    const payload = {
      title: form.title.trim(),
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      neighborhood: form.neighborhood?.trim() || null,
      full_address: form.full_address.trim(),
      postal_code: form.postal_code?.trim() || null,
      is_default: form.is_default,
    }
    if (editing) {
      const { error: err } = await supabase.from('addresses').update(payload).eq('id', editing.id)
      if (err) setError(err.message)
      else { resetForm(); fetchAddresses() }
    } else {
      const { error: err } = await supabase.from('addresses').insert({ ...payload, user_id: user?.id })
      if (err) setError(err.message)
      else { resetForm(); fetchAddresses() }
    }
    setSubmitting(false)
  }

  const setDefault = async (id: string) => {
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.from('addresses').update({ is_default: false }).eq('user_id', user?.id)
    await supabase.from('addresses').update({ is_default: true }).eq('id', id)
    fetchAddresses()
  }

  const deleteAddress = async (id: string) => {
    if (!confirm('Bu adresi silmek istediğinize emin misiniz?')) return
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.from('addresses').delete().eq('id', id)
    fetchAddresses()
  }

  return (
    <div className="dash-inner">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <h1 className="dash-title">Adreslerim</h1>
          <p style={{ color: 'var(--brown-mid)', marginTop: 4 }}>
            Teslimat adreslerinizi yönetin.
          </p>
        </div>
        <button
          type="button"
          className="btn-gold"
          onClick={() => { setEditing(null); setForm(INITIAL); setShowForm(true); setError('') }}
          style={{ padding: '10px 20px', fontSize: 11, letterSpacing: 1.5 }}
        >
          + Yeni Adres
        </button>
      </div>

      {loading ? (
        <div className="loading-wrap">
          <div className="loading-spinner" />
        </div>
      ) : addresses.length === 0 && !showForm ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--brown-mid)', background: 'var(--white)', borderRadius: 12, boxShadow: '0 2px 12px rgba(196,124,124,.08)' }}>
          <p style={{ marginBottom: 16 }}>Henüz kayıtlı adresiniz yok.</p>
          <button type="button" className="btn-gold" onClick={() => setShowForm(true)}>
            İlk adresinizi ekleyin
          </button>
        </div>
      ) : (
        <div className="address-list" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {addresses.map((a) => (
            <div key={a.id} className="order-card" style={{ position: 'relative' }}>
              {a.is_default && (
                <span style={{ position: 'absolute', top: 16, right: 16, fontSize: 10, letterSpacing: 1, color: 'var(--gold)', fontWeight: 600 }}>Varsayılan</span>
              )}
              <div className="order-card-head" style={{ marginBottom: 8 }}>
                <strong>{a.title}</strong>
              </div>
              <p style={{ fontSize: 13, color: 'var(--brown-mid)', lineHeight: 1.6, marginBottom: 12 }}>
                {a.full_name} · {a.phone}<br />
                {a.full_address}, {a.district}, {a.city}
                {a.postal_code && ` ${a.postal_code}`}
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {!a.is_default && (
                  <button type="button" className="auth-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} onClick={() => setDefault(a.id)}>
                    Varsayılan yap
                  </button>
                )}
                <button type="button" className="auth-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} onClick={() => openEdit(a)}>
                  Düzenle
                </button>
                <button type="button" className="auth-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--rose-deep)' }} onClick={() => deleteAddress(a.id)}>
                  Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="cart-overlay open address-modal-overlay" onClick={resetForm}>
          <div className="auth-card address-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 20, fontSize: 18 }}>{editing ? 'Adresi düzenle' : 'Yeni adres ekle'}</h2>
            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-field">
                <label>Başlık (örn: Ev, İş)</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ev" required />
              </div>
              <div className="auth-field">
                <label>Ad Soyad</label>
                <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Ad Soyad" required />
              </div>
              <div className="auth-field">
                <label>Telefon</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="05XX XXX XX XX" required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="auth-field">
                  <label>İl</label>
                  <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="İstanbul" required />
                </div>
                <div className="auth-field">
                  <label>İlçe</label>
                  <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="Kadıköy" required />
                </div>
              </div>
              <div className="auth-field">
                <label>Mahalle (opsiyonel)</label>
                <input value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} placeholder="Mahalle" />
              </div>
              <div className="auth-field">
                <label>Açık adres</label>
                <textarea
                  value={form.full_address}
                  onChange={(e) => setForm({ ...form, full_address: e.target.value })}
                  placeholder="Sokak, bina no, daire no..."
                  required
                  rows={3}
                  style={{ padding: 12, border: '1px solid var(--rose-pale)', borderRadius: 8, fontFamily: 'inherit', resize: 'vertical' }}
                />
              </div>
              <div className="auth-field">
                <label>Posta kodu (opsiyonel)</label>
                <input value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} placeholder="34000" />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13 }}>
                <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} style={{ accentColor: 'var(--gold)' }} />
                Varsayılan adres olarak kaydet
              </label>
              {error && <p className="auth-error">{error}</p>}
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="submit" className="btn-gold auth-submit" disabled={submitting}>
                  {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <button type="button" className="auth-link" onClick={resetForm} style={{ alignSelf: 'center' }}>
                  İptal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
