'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'

export default function AuthCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState('')

  useEffect(() => {
    const run = async () => {
      const code = searchParams.get('code')
      const next = searchParams.get('next') || '/hesabim'

      if (!code) {
        router.replace(next)
        return
      }

      const supabase = getSupabase()
      if (!supabase) {
        setError('Bağlantı kurulamadı.')
        return
      }

      const { error: err } = await supabase.auth.exchangeCodeForSession(code)
      if (err) {
        setError(err.message)
        return
      }

      router.replace(next)
      router.refresh()
    }

    run()
  }, [searchParams, router])

  if (error) {
    return (
      <div className="prod-sec" style={{ paddingTop: 80, textAlign: 'center' }}>
        <p style={{ color: 'var(--rose-dark)', marginBottom: 16 }}>{error}</p>
        <a href="/giris" className="btn-gold" style={{ textDecoration: 'none', color: 'inherit' }}>
          Giriş Sayfasına Dön
        </a>
      </div>
    )
  }

  return (
    <div className="prod-sec" style={{ paddingTop: 80, textAlign: 'center' }}>
      <p>Giriş tamamlanıyor...</p>
    </div>
  )
}
