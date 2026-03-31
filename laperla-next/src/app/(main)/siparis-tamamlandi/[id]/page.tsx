'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { getSupabase } from '@/lib/supabase'

export default function SiparisTamamlandiPage() {
  const params = useParams()
  const id = params.id as string
  const { user } = useAuth()
  const [orderNumber, setOrderNumber] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !user || !id) {
      setLoading(false)
      return
    }
    supabase
      .from('orders')
      .select('order_number')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setOrderNumber((data as { order_number?: string } | null)?.order_number ?? null)
        setLoading(false)
      })
  }, [user, id])

  const waDigits = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '').replace(/\D/g, '')

  return (
    <section className="prod-sec" style={{ paddingTop: 48, paddingBottom: 60, maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>🌸</div>
      <h1 className="sec-title" style={{ marginBottom: 12 }}>Teşekkür <em className="sec-em">Ederiz</em></h1>
      <p style={{ color: 'var(--brown-mid)', lineHeight: 1.7, marginBottom: 8 }}>
        Siparişiniz alındı. Onay e-postası (hesabınızda e-posta varsa) gönderilir.
      </p>
      {loading ? (
        <div className="loading-wrap" style={{ justifyContent: 'center', marginTop: 24 }}>
          <div className="loading-spinner" />
        </div>
      ) : orderNumber ? (
        <p style={{ fontSize: 18, fontFamily: 'Cormorant Garamond, serif', color: 'var(--brown)', marginTop: 16 }}>
          Sipariş numaranız: <strong>{orderNumber}</strong>
        </p>
      ) : (
        <p style={{ color: 'var(--rose-dark)', marginTop: 16 }}>Sipariş bilgisi yüklenemedi.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 32, alignItems: 'center' }}>
        <Link href={`/hesabim/siparislerim/${id}`} className="btn-gold" style={{ display: 'inline-block', padding: '12px 28px', textDecoration: 'none', color: 'inherit' }}>
          Sipariş detayına git
        </Link>
        <Link href="/urunler" className="btn-out" style={{ display: 'inline-block', padding: '12px 28px', textDecoration: 'none', color: 'inherit' }}>
          Alışverişe devam
        </Link>
        {waDigits.length >= 10 && orderNumber && (
          <a
            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(`Merhaba, siparişimi sormak istiyorum. Sipariş no: ${orderNumber}`)}`}
            className="wa-btn"
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none' }}
          >
            WhatsApp ile iletişim
          </a>
        )}
      </div>
    </section>
  )
}
