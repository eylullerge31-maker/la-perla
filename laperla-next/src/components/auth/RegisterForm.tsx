'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { authErrorToTurkish } from '@/lib/auth-errors'

export default function RegisterForm() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!fullName.trim()) {
      setError('Ad soyad gerekli.')
      return
    }
    if (!email.trim()) {
      setError('E-posta adresi gerekli.')
      return
    }
    if (!password || password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.')
      return
    }
    if (!agreeTerms) {
      setError('Kullanım koşullarını kabul etmelisiniz.')
      return
    }

    const supabase = getSupabase()
    if (!supabase) {
      setError('Bağlantı kurulamadı.')
      return
    }

    setLoading(true)
    const { error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback?next=/hesabim`,
      },
    })
    setLoading(false)

    if (err) {
      setError(authErrorToTurkish(err))
      return
    }

    const { data } = await supabase.auth.getSession()
    if (data.session) {
      router.push('/hesabim')
      router.refresh()
    } else {
      setError('Kayıt başarılı. E-posta adresinize gelen doğrulama linkine tıklayın. (Spam klasörünü kontrol edin)')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="auth-field">
        <label htmlFor="reg-name">Ad Soyad</label>
        <input
          id="reg-name"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Adınız Soyadınız"
          autoComplete="name"
          disabled={loading}
        />
      </div>
      <div className="auth-field">
        <label htmlFor="reg-email">E-posta</label>
        <input
          id="reg-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ornek@email.com"
          autoComplete="email"
          disabled={loading}
        />
      </div>
      <div className="auth-field">
        <label htmlFor="reg-password">Şifre</label>
        <input
          id="reg-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="En az 6 karakter"
          autoComplete="new-password"
          disabled={loading}
        />
      </div>
      <label className="auth-check">
        <input
          type="checkbox"
          checked={agreeTerms}
          onChange={(e) => setAgreeTerms(e.target.checked)}
          disabled={loading}
        />
        <span>Kullanım koşullarını kabul ediyorum</span>
      </label>
      {error && <p className="auth-error">{error}</p>}
      <button type="submit" className="btn-gold auth-submit" disabled={loading}>
        {loading ? 'Kaydediliyor...' : 'Kayıt Ol'}
      </button>
    </form>
  )
}
