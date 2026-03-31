'use client'

import Link from 'next/link'
import { useCart } from '@/context/CartContext'

const WA_SVG = (size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="white">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
)

export default function SepetPage() {
  const { cart, removeCart, setLineQuantity, total, fmt, hasCheckoutEligibleLines } = useCart()

  return (
    <section className="prod-sec" style={{ paddingTop: 40, maxWidth: 800, margin: '0 auto' }}>
      <div className="sec-head">
        <span className="sec-tag">✦ Sepetim</span>
        <h2 className="sec-title">Alışveriş <em className="sec-em">Sepetiniz</em></h2>
        <div className="sec-line"></div>
      </div>

      {cart.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <span style={{ fontSize: 64 }}>🛍️</span>
          <p style={{ marginTop: 16, fontSize: 18, color: 'var(--brown)' }}>Sepetiniz boş</p>
          <p style={{ fontSize: 14, color: 'var(--rose-dark)', marginTop: 8 }}>Alışverişe başlamak için ürün ekleyin</p>
          <Link href="/urunler" className="btn-gold" style={{ display: 'inline-block', marginTop: 24, textDecoration: 'none', color: 'inherit' }}>Ürünlere Git</Link>
        </div>
      ) : (
        <>
          {!hasCheckoutEligibleLines && (
            <p style={{ fontSize: 13, color: 'var(--rose-dark)', marginBottom: 16, padding: 12, background: 'var(--white)', borderRadius: 10 }}>
              Bazı satırlarda ürün kimliği yok. Ödeme için ürünleri{' '}
              <Link href="/urunler" style={{ color: 'var(--brown)' }}>katalogdan</Link> yeniden ekleyin.
            </p>
          )}
          <div style={{ background: 'var(--white)', borderRadius: 14, padding: 24, boxShadow: '0 3px 16px rgba(196,124,124,.1)' }}>
            {cart.map((it, i) => (
              <div key={i} className="cart-item" style={{ borderBottom: '1px solid var(--rose-pale)', paddingBottom: 16, marginBottom: 16, alignItems: 'center' }}>
                <div className="cart-item-img" style={{ overflow: 'hidden', borderRadius: 8 }}>
                  {it.imageUrl ? (
                    <img src={it.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    '🛍️'
                  )}
                </div>
                <div className="cart-item-info" style={{ flex: 1 }}>
                  <p className="cart-item-name">{it.name}</p>
                  <p className="cart-item-price">{fmt(it.price)} / adet</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <button type="button" className="btn-out" style={{ padding: '4px 10px', minWidth: 32 }} onClick={() => setLineQuantity(i, it.quantity - 1)}>−</button>
                    <span style={{ fontSize: 14, minWidth: 24, textAlign: 'center' }}>{it.quantity}</span>
                    <button type="button" className="btn-out" style={{ padding: '4px 10px', minWidth: 32 }} onClick={() => setLineQuantity(i, it.quantity + 1)}>+</button>
                  </div>
                </div>
                <div style={{ textAlign: 'right', minWidth: 88 }}>
                  <p className="cart-item-price" style={{ marginBottom: 8 }}>{fmt(it.price * it.quantity)}</p>
                  <button className="cart-remove" onClick={() => removeCart(i)} type="button">✕</button>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ fontFamily: 'Cormorant Garamond', fontSize: 24, color: 'var(--brown)' }}>
              Toplam: <strong>{fmt(total)}</strong>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/urunler" className="btn-out" style={{ padding: '12px 24px', textDecoration: 'none', color: 'inherit' }}>Alışverişe Devam</Link>
              <Link
                href={hasCheckoutEligibleLines ? '/odeme' : '#'}
                className="btn-gold"
                style={{
                  padding: '12px 24px',
                  textDecoration: 'none',
                  color: 'inherit',
                  opacity: hasCheckoutEligibleLines ? 1 : 0.45,
                  pointerEvents: hasCheckoutEligibleLines ? 'auto' : 'none',
                }}
              >
                Ödemeye Geç
              </Link>
              <a href="https://wa.me/900000000000" className="wa-btn" target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {WA_SVG(18)} WhatsApp Sipariş
              </a>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
