'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { authErrorToTurkish } from '@/lib/auth-errors'

export default function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') || '/hesabim'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('E-posta adresi gerekli.')
      return
    }
    if (!password) {
      setError('Şifre gerekli.')
      return
    }

    const supabase = getSupabase()
    if (!supabase) {
      setError('Bağlantı kurulamadı.')
      return
    }

    setLoading(true)
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)

    if (err) {
      setError(authErrorToTurkish(err))
      return
    }
    router.push(redirect)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="auth-field">
        <label htmlFor="login-email">E-posta</label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ornek@email.com"
          autoComplete="email"
          disabled={loading}
        />
      </div>
      <div className="auth-field">
        <label htmlFor="login-password">Şifre</label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
          disabled={loading}
        />
      </div>
      <div className="auth-row">
        <span />
        <Link href="/sifremi-unuttum" className="auth-link">Şifremi unuttum</Link>
      </div>
      {error && <p className="auth-error">{error}</p>}
      <button type="submit" className="btn-gold auth-submit" disabled={loading}>
        {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
      </button>
    </form>
  )
}
