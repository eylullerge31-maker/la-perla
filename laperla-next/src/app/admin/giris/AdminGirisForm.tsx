'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { authErrorToTurkish } from '@/lib/auth-errors'

export default function AdminGirisForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') || '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !anon) {
      setError('Supabase env eksik')
      return
    }

    // Admin giriş için cookie tabanlı oturum oluşturmak gerekiyor.
    // Böylece middleware/server tarafı session’ı okuyabilir.
    const supabase = createBrowserClient(url, anon)

    setLoading(true)
    const { data, error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)

    if (err) {
      setError(authErrorToTurkish(err))
      return
    }

    // Admin kontrolünü DB fonksiyonuna bağla.
    let isAdmin = false
    let adminCheckError: string | null = null
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('laperla_is_admin')
      if (!rpcErr && rpcData === true) isAdmin = true
      if (rpcErr) adminCheckError = rpcErr.message
    } catch {
      // RPC başarısızsa metadata fallback.
      const role = data.user?.app_metadata?.role ?? data.user?.user_metadata?.role
      if (role === 'admin') isAdmin = true
    }

    if (!isAdmin) {
      await supabase.auth.signOut()
      setError(adminCheckError ? `Admin kontrol hatası: ${adminCheckError}` : 'Bu hesap yönetici yetkisine sahip değil.')
      return
    }

    const target = redirect.startsWith('/admin') ? redirect : '/admin'
    // Middleware + cookie okuma için tam reload kullanıyoruz.
    window.location.href = target
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(160deg, #7a3a3a 0%, #a85a5a 45%, #f8f0f0 100%)',
        padding: 24,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: '#fff',
          borderRadius: 16,
          padding: 36,
          boxShadow: '0 12px 40px rgba(122,58,58,.2)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 26, letterSpacing: '0.15em', color: '#7a3a3a' }}>
            LA PERLA
          </div>
          <div style={{ fontSize: 11, letterSpacing: '0.2em', color: '#c9a84c', marginTop: 6 }}>ADMIN</div>
        </div>

        <form onSubmit={onSubmit}>
          {error && (
            <div style={{ background: '#fde8e8', color: '#7a3a3a', padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div className="admin-field">
            <label htmlFor="adm-email">E-posta</label>
            <input
              id="adm-email"
              className="admin-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adm-pass">Şifre</label>
            <input
              id="adm-pass"
              className="admin-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              marginTop: 8,
              background: '#c9a84c',
              color: '#fff',
              borderRadius: 8,
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.75 : 1,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {loading ? 'Giriş…' : 'Giriş yap'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: '#a85a5a' }}>
          <Link href="/giris" style={{ color: '#7a3a3a' }}>
            Müşteri girişi
          </Link>
        </p>
      </div>
    </div>
  )
}

