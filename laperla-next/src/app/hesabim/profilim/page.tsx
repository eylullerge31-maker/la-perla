'use client'

import { useEffect, useState, useRef } from 'react'
import Image from 'next/image'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

type Profile = {
  id: string
  full_name: string | null
  phone: string | null
  birth_date: string | null
  avatar_url: string | null
}

export default function ProfilimPage() {
  const { user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ full_name: '', phone: '', birth_date: '' })

  const getAvatarUrl = (path: string | null) => {
    if (!path) return null
    const supabase = getSupabase()
    if (!supabase) return path.startsWith('http') ? path : null
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    return data.publicUrl
  }

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !user) {
      setLoading(false)
      return
    }
    const fetchProfile = async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, phone, birth_date, avatar_url').eq('id', user.id).maybeSingle()
      if (data) {
        setProfile(data as Profile)
        setForm({
          full_name: data.full_name || user.user_metadata?.full_name || '',
          phone: data.phone || user.phone || '',
          birth_date: data.birth_date ? data.birth_date.slice(0, 10) : '',
        })
        const url = data.avatar_url ? getAvatarUrl(data.avatar_url) : (user.user_metadata?.avatar_url || null)
        setAvatarPreview(url)
      } else {
        setForm({
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || '',
          phone: user.phone || '',
          birth_date: '',
        })
        setAvatarPreview(user.user_metadata?.avatar_url || null)
      }
      setLoading(false)
    }
    fetchProfile()
  }, [user])

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    if (!file.type.startsWith('image/')) {
      setError('Lütfen bir görsel dosyası seçin (JPG, PNG, vb.)')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Dosya boyutu 2 MB\'dan küçük olmalı.')
      return
    }
    setError('')
    setUploading(true)
    const supabase = getSupabase()
    if (!supabase) return
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${user.id}/avatar-${Date.now()}.${ext}`
    const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (uploadErr) {
      setError(uploadErr.message)
      setUploading(false)
      return
    }
    const { error: updateErr } = await supabase.from('profiles').upsert(
      { id: user.id, avatar_url: path, updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    )
    if (updateErr) {
      setError(updateErr.message)
    } else {
      setProfile((p) => (p ? { ...p, avatar_url: path } : null))
      setAvatarPreview(getAvatarUrl(path))
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    }
    setUploading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    const supabase = getSupabase()
    if (!supabase || !user) return
    setSubmitting(true)
    const payload = {
      full_name: form.full_name.trim() || null,
      phone: form.phone.trim() || null,
      birth_date: form.birth_date || null,
      updated_at: new Date().toISOString(),
    }
    const { error: err } = await supabase.from('profiles').upsert({ id: user.id, ...payload }, { onConflict: 'id' })
    if (err) {
      setError(err.message)
    } else {
      setSuccess(true)
      setProfile((p) => (p ? { ...p, ...payload } : null))
    }
    setSubmitting(false)
  }

  return (
    <div className="dash-inner profilim-page">
      <header className="profilim-header">
        <h1 className="dash-title">Profilim</h1>
        <p className="profilim-sub">Hesap bilgilerinizi güncelleyin.</p>
      </header>

      {loading ? (
        <div className="loading-wrap">
          <div className="loading-spinner" />
        </div>
      ) : (
        <div className="auth-card profilim-card">
          <div className="profilim-avatar-row">
            <button
              type="button"
              className="profilim-avatar-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {avatarPreview ? (
                <Image src={avatarPreview} alt="Profil" width={96} height={96} style={{ objectFit: 'cover' }} unoptimized />
              ) : (
                <span style={{ fontSize: 36 }}>👤</span>
              )}
              {uploading && (
                <span style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 12 }}>
                  Yükleniyor...
                </span>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: 'none' }}
            />
            <div className="profilim-avatar-text">
              <p className="profilim-avatar-label">Profil fotoğrafı</p>
              <p className="profilim-avatar-hint">Fotoğrafa tıklayarak yeni görsel yükleyin (max 2 MB)</p>
            </div>
          </div>
          <p className="profilim-login-info">
            Giriş: {user?.email || user?.phone || '—'}
          </p>
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label>Ad Soyad</label>
              <input
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Ad Soyad"
              />
            </div>
            <div className="auth-field">
              <label>Telefon</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="05XX XXX XX XX"
              />
            </div>
            <div className="auth-field">
              <label>Doğum tarihi (opsiyonel)</label>
              <input
                type="date"
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            {success && <p className="auth-success">Profil güncellendi.</p>}
            <button type="submit" className="btn-gold auth-submit" disabled={submitting}>
              {submitting ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
