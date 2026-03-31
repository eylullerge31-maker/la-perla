'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import RegisterForm from '@/components/auth/RegisterForm'
import GoogleAuthButton from '@/components/auth/GoogleAuthButton'
import PhoneAuthForm from '@/components/auth/PhoneAuthForm'

type Tab = 'email' | 'google' | 'phone'

function KayitContent() {
  const [tab, setTab] = useState<Tab>('email')

  return (
    <section className="auth-page prod-sec">
      <div className="auth-brand">
        <span className="sec-tag">✦ Hesap</span>
        <h2 className="sec-title">Kayıt <em className="sec-em">Ol</em></h2>
        <p style={{ fontSize: 12, color: 'var(--brown-mid)', marginTop: 8 }}>
          Yeni hesap oluşturun
        </p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${tab === 'email' ? 'active' : ''}`}
            onClick={() => setTab('email')}
          >
            📧 E-posta
          </button>
          <button
            type="button"
            className={`auth-tab ${tab === 'google' ? 'active' : ''}`}
            onClick={() => setTab('google')}
          >
            🔵 Google
          </button>
          <button
            type="button"
            className={`auth-tab ${tab === 'phone' ? 'active' : ''}`}
            onClick={() => setTab('phone')}
          >
            📱 Telefon
          </button>
        </div>

        {tab === 'email' && <RegisterForm />}
        {tab === 'google' && <GoogleAuthButton />}
        {tab === 'phone' && <PhoneAuthForm />}
      </div>

      <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--brown-mid)' }}>
        Zaten hesabınız var mı?{' '}
        <Link href="/giris" className="auth-link">Giriş yapın</Link>
      </p>
    </section>
  )
}

export default function KayitPage() {
  return (
    <Suspense fallback={<div className="prod-sec" style={{ paddingTop: 80, textAlign: 'center' }}>Yükleniyor...</div>}>
      <KayitContent />
    </Suspense>
  )
}
