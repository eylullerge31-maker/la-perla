'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { authErrorToTurkish } from '@/lib/auth-errors'

type Step = 'phone' | 'otp'

export default function PhoneAuthForm() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const formatPhone = (v: string) => {
    const digits = v.replace(/\D/g, '')
    if (digits.startsWith('90')) return `+${digits}`
    if (digits.startsWith('0')) return '+9' + digits
    return digits.length <= 10 ? '+90' + digits : '+' + digits
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const formatted = formatPhone(phone)
    if (formatted.length < 12) {
      setError('Geçerli bir telefon numarası girin (örn: 05XX XXX XX XX)')
      return
    }

    const supabase = getSupabase()
    if (!supabase) {
      setError('Bağlantı kurulamadı.')
      return
    }

    setLoading(true)
    const { error: err } = await supabase.auth.signInWithOtp({
      phone: formatted,
      options: { channel: 'sms' },
    })
    setLoading(false)

    if (err) {
      setError(authErrorToTurkish(err))
      return
    }
    setStep('otp')
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!otp.trim() || otp.length < 6) {
      setError('6 haneli kodu girin.')
      return
    }

    const supabase = getSupabase()
    if (!supabase) {
      setError('Bağlantı kurulamadı.')
      return
    }

    setLoading(true)
    const { error: err } = await supabase.auth.verifyOtp({
      phone: formatPhone(phone),
      token: otp.trim(),
      type: 'sms',
    })
    setLoading(false)

    if (err) {
      setError(authErrorToTurkish(err))
      return
    }
    router.push('/hesabim')
    router.refresh()
  }

  if (step === 'otp') {
    return (
      <form onSubmit={handleVerifyOtp} className="auth-form">
        <p className="auth-hint">
          <strong>{formatPhone(phone)}</strong> numarasına gönderilen 6 haneli kodu girin.
        </p>
        <div className="auth-field">
          <label htmlFor="phone-otp">Doğrulama Kodu</label>
          <input
            id="phone-otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            autoFocus
            disabled={loading}
          />
        </div>
        {error && <p className="auth-error">{error}</p>}
        <button type="submit" className="btn-gold auth-submit" disabled={loading}>
          {loading ? 'Doğrulanıyor...' : 'Doğrula'}
        </button>
        <button
          type="button"
          className="auth-link"
          onClick={() => { setStep('phone'); setOtp(''); setError('') }}
        >
          ← Farklı numara kullan
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleSendOtp} className="auth-form">
      <div className="auth-field">
        <label htmlFor="phone-input">Telefon Numarası</label>
        <input
          id="phone-input"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="05XX XXX XX XX"
          autoComplete="tel"
          disabled={loading}
        />
      </div>
      {error && <p className="auth-error">{error}</p>}
      <button type="submit" className="btn-gold auth-submit" disabled={loading}>
        {loading ? 'Kod gönderiliyor...' : 'SMS Kodu Gönder'}
      </button>
      <p className="auth-note">
        Telefon ile giriş için Supabase Dashboard → Auth → Providers → Phone açık olmalı.
        <br />
        <strong>Test modu:</strong> +905551234567 ile 123456 kodu kullanın.
      </p>
    </form>
  )
}
