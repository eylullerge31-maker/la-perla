'use client'

import { useState } from 'react'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { authErrorToTurkish } from '@/lib/auth-errors'

export default function SifremiUnuttumPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('E-posta adresi girin.')
      return
    }

    const supabase = getSupabase()
    if (!supabase) {
      setError('Bağlantı kurulamadı.')
      return
    }

    setLoading(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback?next=/giris`,
    })
    setLoading(false)

    if (err) {
      setError(authErrorToTurkish(err))
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <section className="auth-page prod-sec">
        <div className="auth-brand">
          <span className="sec-tag">✦ Şifre Sıfırlama</span>
          <h2 className="sec-title">E-posta <em className="sec-em">Gönderildi</em></h2>
        </div>
        <div className="auth-card">
          <p style={{ fontSize: 14, color: 'var(--brown-mid)', lineHeight: 1.6 }}>
            <strong>{email}</strong> adresine şifre sıfırlama linki gönderdik. Gelen kutusunu ve spam klasörünü kontrol edin.
          </p>
          <Link href="/giris" className="btn-gold" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', color: 'inherit', marginTop: 24 }}>
            Giriş Sayfasına Dön
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-page prod-sec">
      <div className="auth-brand">
        <span className="sec-tag">✦ Hesap</span>
        <h2 className="sec-title">Şifremi <em className="sec-em">Unuttum</em></h2>
        <p style={{ fontSize: 12, color: 'var(--brown-mid)', marginTop: 8 }}>
          E-posta adresinizi girin, size şifre sıfırlama linki gönderelim.
        </p>
      </div>

      <div className="auth-card">
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="reset-email">E-posta</label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@email.com"
              autoComplete="email"
              disabled={loading}
            />
          </div>
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="btn-gold auth-submit" disabled={loading}>
            {loading ? 'Gönderiliyor...' : 'Sıfırlama Linki Gönder'}
          </button>
        </form>
      </div>

      <p style={{ textAlign: 'center' }}>
        <Link href="/giris" className="auth-link">← Giriş sayfasına dön</Link>
      </p>
    </section>
  )
}
