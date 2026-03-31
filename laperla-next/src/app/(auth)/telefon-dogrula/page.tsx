'use client'

import PhoneAuthForm from '@/components/auth/PhoneAuthForm'

export default function TelefonDogrulaPage() {
  return (
    <section className="auth-page prod-sec">
      <div className="auth-brand">
        <span className="sec-tag">✦ Telefon</span>
        <h2 className="sec-title">Telefon ile <em className="sec-em">Doğrula</em></h2>
        <p style={{ fontSize: 12, color: 'var(--brown-mid)', marginTop: 8 }}>
          Telefon numaranıza gönderilen kodu girin.
        </p>
      </div>

      <div className="auth-card">
        <PhoneAuthForm />
      </div>
    </section>
  )
}
