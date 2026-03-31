'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { getSupabase } from '@/lib/supabase'
import { shippingCostTl, FREE_SHIPPING_THRESHOLD_TL } from '@/lib/shipping'

type Address = {
  id: string
  title: string
  full_name: string
  phone: string
  city: string
  district: string
  neighborhood: string | null
  full_address: string
  postal_code: string | null
  is_default: boolean
}

const PAYMENT_OPTIONS = [
  { id: 'havale', label: 'Havale / EFT', note: 'Sipariş onayından sonra IBAN bilgisi paylaşılacaktır.' },
  { id: 'kapida', label: 'Kapıda ödeme', note: 'Teslimatta nakit veya kart.' },
  { id: 'kart', label: 'Kredi / banka kartı', note: 'Ödeme altyapısı (iyzico) Aşama 6’da aktif olacak — şimdilik seçebilirsiniz.' },
] as const

function addressToJson(a: Address) {
  return {
    title: a.title,
    full_name: a.full_name,
    phone: a.phone,
    city: a.city,
    district: a.district,
    neighborhood: a.neighborhood,
    full_address: a.full_address,
    postal_code: a.postal_code,
  }
}

export default function OdemePage() {
  const router = useRouter()
  const { user, session, loading: authLoading } = useAuth()
  const { cart, total: cartSubtotal, fmt, clearCart, hasCheckoutEligibleLines } = useCart()
  const [step, setStep] = useState(1)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [addrLoading, setAddrLoading] = useState(true)
  const [selectedAddrId, setSelectedAddrId] = useState<string | null>(null)
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_OPTIONS[0].id)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const shipping = useMemo(() => shippingCostTl(cartSubtotal), [cartSubtotal])
  const grandTotal = cartSubtotal + shipping

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(`/giris?redirect=${encodeURIComponent('/odeme')}`)
    }
  }, [user, authLoading, router])

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !user) {
      setAddrLoading(false)
      return
    }
    supabase
      .from('addresses')
      .select('*')
      .order('is_default', { ascending: false })
      .then(({ data }) => {
        const list = (data as Address[]) || []
        setAddresses(list)
        const def = list.find((a) => a.is_default) || list[0]
        if (def) setSelectedAddrId(def.id)
        setAddrLoading(false)
      })
  }, [user])

  const selectedAddr = addresses.find((a) => a.id === selectedAddrId)

  const handlePlaceOrder = async () => {
    setError('')
    const supabase = getSupabase()
    if (!supabase || !user || !session?.access_token) {
      setError('Oturum bulunamadı.')
      return
    }
    if (!hasCheckoutEligibleLines) {
      setError('Sepette yalnızca katalog ürünleri olmalı. Lütfen sepeti temizleyip ürünleri yeniden ekleyin.')
      return
    }
    if (!selectedAddr) {
      setError('Lütfen teslimat adresi seçin.')
      return
    }

    const items = cart
      .filter((l) => l.productId)
      .map((l) => ({ product_id: l.productId, quantity: l.quantity }))

    const paymentLabel = PAYMENT_OPTIONS.find((p) => p.id === paymentId)?.label || paymentId

    setSubmitting(true)
    const { data, error: rpcErr } = await supabase.rpc('place_order', {
      p_shipping_address: addressToJson(selectedAddr),
      p_payment_method: paymentLabel,
      p_items: items,
      p_shipping_cost: shipping,
      p_discount: 0,
      p_notes: notes.trim() || null,
    })

    setSubmitting(false)

    if (rpcErr) {
      setError(rpcErr.message || 'Sipariş oluşturulamadı.')
      return
    }

    const payload = data as { order_id?: string; order_number?: string } | null
    const orderId = payload?.order_id
    if (!orderId) {
      setError('Sipariş yanıtı geçersiz.')
      return
    }

    clearCart()

    try {
      await fetch('/api/order/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ orderId }),
      })
    } catch {
      /* e-posta hatası siparişi engellemez */
    }

    router.push(`/siparis-tamamlandi/${orderId}`)
  }

  if (authLoading || !user) {
    return (
      <section className="prod-sec" style={{ paddingTop: 80, textAlign: 'center' }}>
        <div className="loading-wrap" style={{ justifyContent: 'center' }}>
          <div className="loading-spinner" />
        </div>
      </section>
    )
  }

  if (cart.length === 0) {
    return (
      <section className="prod-sec" style={{ paddingTop: 40, maxWidth: 600, margin: '0 auto' }}>
        <div className="sec-head">
          <span className="sec-tag">✦ Ödeme</span>
          <h2 className="sec-title">Sepetiniz <em className="sec-em">Boş</em></h2>
          <div className="sec-line" />
        </div>
        <p style={{ textAlign: 'center', color: 'var(--brown-mid)' }}>
          Önce ürün ekleyin.
        </p>
        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <Link href="/urunler" className="btn-gold" style={{ textDecoration: 'none', color: 'inherit' }}>Ürünlere Git</Link>
        </div>
      </section>
    )
  }

  if (!hasCheckoutEligibleLines) {
    return (
      <section className="prod-sec" style={{ paddingTop: 40, maxWidth: 640, margin: '0 auto' }}>
        <div className="sec-head">
          <span className="sec-tag">✦ Ödeme</span>
          <h2 className="sec-title">Sepet <em className="sec-em">Güncellenmeli</em></h2>
          <div className="sec-line" />
        </div>
        <div style={{ background: 'var(--white)', borderRadius: 14, padding: 28, boxShadow: '0 3px 16px rgba(196,124,124,.1)' }}>
          <p style={{ color: 'var(--rose-dark)', lineHeight: 1.6 }}>
            Sipariş ve stok takibi için sepetteki ürünlerin veritabanı kaydı olmalı. Eski veya örnek ürün satırları varsa lütfen sepeti temizleyip{' '}
            <Link href="/urunler" style={{ color: 'var(--brown)' }}>ürünler</Link> sayfasından yeniden ekleyin.
          </p>
          <Link href="/sepet" className="btn-out" style={{ display: 'inline-block', marginTop: 20, textDecoration: 'none', color: 'inherit' }}>
            Sepete Dön
          </Link>
        </div>
      </section>
    )
  }

  const steps = ['Adres', 'Ödeme', 'Onay']

  return (
    <section className="prod-sec" style={{ paddingTop: 40, maxWidth: 720, margin: '0 auto', paddingBottom: 60 }}>
      <div className="sec-head">
        <span className="sec-tag">✦ Ödeme</span>
        <h2 className="sec-title">Güvenli <em className="sec-em">Ödeme</em></h2>
        <div className="sec-line" />
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 32, flexWrap: 'wrap' }}>
        {steps.map((label, i) => {
          const n = i + 1
          const active = step === n
          const done = step > n
          return (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 600,
                  background: done ? 'var(--gold)' : active ? 'var(--rose-dark)' : 'var(--rose-pale)',
                  color: done || active ? 'var(--white)' : 'var(--brown-mid)',
                }}
              >
                {done ? '✓' : n}
              </span>
              <span style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: active ? 'var(--brown)' : 'var(--brown-mid)' }}>
                {label}
              </span>
              {i < steps.length - 1 && <span style={{ color: 'var(--rose-pale)', marginLeft: 4 }}>—</span>}
            </div>
          )
        })}
      </div>

      {error && (
        <div style={{ background: '#fde8e8', color: '#7A3A3A', padding: 14, borderRadius: 10, marginBottom: 20, fontSize: 14 }}>
          {error}
        </div>
      )}

      {step === 1 && (
        <div style={{ background: 'var(--white)', borderRadius: 14, padding: 28, boxShadow: '0 3px 16px rgba(196,124,124,.1)' }}>
          <h3 style={{ fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Teslimat adresi</h3>
          {addrLoading ? (
            <div className="loading-wrap"><div className="loading-spinner" /></div>
          ) : addresses.length === 0 ? (
            <p style={{ color: 'var(--brown-mid)', marginBottom: 16 }}>Kayıtlı adres yok.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {addresses.map((a) => (
                <li key={a.id} style={{ marginBottom: 12 }}>
                  <label
                    style={{
                      display: 'block',
                      padding: 16,
                      borderRadius: 10,
                      border: selectedAddrId === a.id ? '2px solid var(--gold)' : '1px solid var(--rose-pale)',
                      cursor: 'pointer',
                      background: selectedAddrId === a.id ? 'var(--cream)' : 'transparent',
                    }}
                  >
                    <input
                      type="radio"
                      name="addr"
                      checked={selectedAddrId === a.id}
                      onChange={() => setSelectedAddrId(a.id)}
                      style={{ marginRight: 10 }}
                    />
                    <strong>{a.title}</strong> — {a.full_name}
                    <div style={{ fontSize: 12, color: 'var(--brown-mid)', marginTop: 6 }}>
                      {a.district}, {a.city} · {a.full_address}
                    </div>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/hesabim/adreslerim" className="btn-out" style={{ padding: '10px 20px', textDecoration: 'none', color: 'inherit' }}>
              + Yeni adres ekle
            </Link>
            <button
              type="button"
              className="btn-gold"
              disabled={!selectedAddr}
              onClick={() => setStep(2)}
              style={{ padding: '10px 24px', border: 'none', cursor: selectedAddr ? 'pointer' : 'not-allowed', opacity: selectedAddr ? 1 : 0.5 }}
            >
              Devam et →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div style={{ background: 'var(--white)', borderRadius: 14, padding: 28, boxShadow: '0 3px 16px rgba(196,124,124,.1)' }}>
          <h3 style={{ fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Ödeme yöntemi</h3>
          <p style={{ fontSize: 12, color: 'var(--brown-mid)', marginBottom: 20 }}>Kart ödemesi bir sonraki aşamada (iyzico) etkinleştirilecek.</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {PAYMENT_OPTIONS.map((p) => (
              <li key={p.id} style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: 'block',
                    padding: 14,
                    borderRadius: 10,
                    border: paymentId === p.id ? '2px solid var(--gold)' : '1px solid var(--rose-pale)',
                    cursor: 'pointer',
                  }}
                >
                  <input type="radio" name="pay" checked={paymentId === p.id} onChange={() => setPaymentId(p.id)} style={{ marginRight: 10 }} />
                  <strong>{p.label}</strong>
                  <div style={{ fontSize: 11, color: 'var(--brown-mid)', marginTop: 6, marginLeft: 24 }}>{p.note}</div>
                </label>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            <button type="button" className="btn-out" onClick={() => setStep(1)} style={{ padding: '10px 20px' }}>
              ← Geri
            </button>
            <button type="button" className="btn-gold" onClick={() => setStep(3)} style={{ padding: '10px 24px', border: 'none', cursor: 'pointer' }}>
              Devam et →
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{ background: 'var(--white)', borderRadius: 14, padding: 28, boxShadow: '0 3px 16px rgba(196,124,124,.1)' }}>
          <h3 style={{ fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--rose-dark)', marginBottom: 16 }}>Sipariş özeti</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 16px', fontSize: 13 }}>
            {cart.map((it, i) => (
              <li key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--rose-pale)' }}>
                <span>{it.name} × {it.quantity}</span>
                <span>{fmt(it.price * it.quantity)}</span>
              </li>
            ))}
          </ul>
          <div style={{ fontSize: 13, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
            <span>Ara toplam</span>
            <span>{fmt(cartSubtotal)}</span>
          </div>
          <div style={{ fontSize: 13, marginBottom: 8, display: 'flex', justifyContent: 'space-between', color: shipping === 0 ? 'var(--rose-dark)' : 'inherit' }}>
            <span>Kargo {cartSubtotal >= FREE_SHIPPING_THRESHOLD_TL ? '(ücretsiz)' : ''}</span>
            <span>{shipping === 0 ? '0 ₺' : fmt(shipping)}</span>
          </div>
          <div style={{ fontSize: 18, fontFamily: 'Cormorant Garamond, serif', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--rose-pale)', display: 'flex', justifyContent: 'space-between' }}>
            <span>Toplam</span>
            <strong>{fmt(grandTotal)}</strong>
          </div>

          {selectedAddr && (
            <div style={{ marginTop: 20, fontSize: 12, color: 'var(--brown-mid)', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--brown)' }}>Teslimat:</strong> {selectedAddr.full_name}, {selectedAddr.full_address}, {selectedAddr.district}/{selectedAddr.city}
            </div>
          )}

          <label style={{ display: 'block', marginTop: 20, fontSize: 13 }}>
            Sipariş notu (isteğe bağlı)
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              style={{ width: '100%', marginTop: 8, padding: 10, borderRadius: 8, border: '1px solid var(--rose-pale)', fontFamily: 'inherit' }}
            />
          </label>

          <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn-out" onClick={() => setStep(2)} style={{ padding: '10px 20px' }}>
              ← Geri
            </button>
            <button
              type="button"
              className="btn-gold"
              disabled={submitting}
              onClick={handlePlaceOrder}
              style={{ padding: '12px 28px', border: 'none', cursor: submitting ? 'wait' : 'pointer' }}
            >
              {submitting ? 'İşleniyor…' : 'Siparişi onayla'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
