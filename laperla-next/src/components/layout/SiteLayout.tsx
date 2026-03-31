'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useCart } from '@/context/CartContext'
import { useModal } from '@/context/ModalContext'
import NavAuthLinks from './NavAuthLinks'

const WA_SVG = (size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="white">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
)

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const { cart, removeCart, openCart, closeCart, total, itemCount, isCartOpen, fmt: fmtPrice, addCart } = useCart()
  const { modalData, closeModal } = useModal()

  useEffect(() => {
    document.body.style.overflow = isCartOpen || !!modalData ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isCartOpen, modalData])

  const handleModalAdd = () => {
    if (modalData) {
      addCart({
        name: modalData.name,
        brand: modalData.brand,
        price: modalData.price,
        imageUrl: modalData.imageUrl,
        productId: modalData.productId,
        slug: modalData.slug,
      })
      closeModal()
      setTimeout(openCart, 300)
    }
  }

  return (
    <>
      <div className="ann">🌸 500 TL üzeri ücretsiz kargo · WhatsApp sipariş · @laperla_esarp</div>

      <nav className="site-nav">
        <Link className="nav-logo" href="/">
          <span className="nav-logo-main">La Perla</span>
          <span className="nav-logo-sub">Eşarp & Aksesuar</span>
        </Link>
        <ul className="nav-links">
          <li><Link href="/#kategoriler">Kategoriler</Link></li>
          <li><Link href="/urunler">Ürünler</Link></li>
          <li><Link href="/magaza">Mağaza</Link></li>
          <li><Link href="/#iletisim">İletişim</Link></li>
        </ul>
        <div className="nav-right">
          <NavAuthLinks />
          <button className="cart-btn" onClick={openCart} type="button">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7A3A3A" strokeWidth="1.5">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            <div className="cart-badge" style={{ display: itemCount > 0 ? 'flex' : 'none' }}>{itemCount}</div>
          </button>
          <a href="https://wa.me/900000000000" className="wa-btn" target="_blank" rel="noopener noreferrer">
            {WA_SVG(18)} WhatsApp Sipariş
          </a>
        </div>
      </nav>

      <main>{children}</main>

      <footer id="iletisim">
        <div className="foot-top">
          <div className="foot-brand">
            <Link href="/" className="foot-logo-link">
              <img src="/logo.png" alt="La Perla Eşarp & Aksesuar" width={180} height={56} className="foot-logo-img" decoding="async" />
            </Link>
            <span className="foot-logo-tagline">Zarafetin Adresi</span>
            <p className="foot-desc">Eşarp, çanta ve aksesuar dünyasında zarafetin adresi. Her ürünümüzde kalite ve estetik bir arada.</p>
          </div>
          <div className="foot-col"><h4>Kategoriler</h4><ul className="foot-links-col"><li><Link href="/#kategoriler">Eşarplar</Link></li><li><Link href="/urunler">Çantalar</Link></li><li><Link href="/urunler">Takılar</Link></li><li><Link href="/urunler">Aksesuar</Link></li><li><Link href="/urunler">Hediyeler</Link></li></ul></div>
          <div className="foot-col"><h4>Bilgi</h4><ul className="foot-links-col"><li><Link href="#">Hakkımızda</Link></li><li><Link href="#">Kargo Bilgisi</Link></li><li><Link href="#">İade Politikası</Link></li><li><Link href="#">SSS</Link></li></ul></div>
          <div className="foot-col"><h4>İletişim</h4><ul className="foot-links-col"><li><a href="https://wa.me/900000000000" target="_blank" rel="noopener noreferrer">WhatsApp Sipariş</a></li><li><a href="https://www.instagram.com/laperla_esarp" target="_blank" rel="noopener noreferrer">Instagram DM</a></li><li><Link href="#">E-posta</Link></li><li><Link href="/magaza">Mağaza Ziyareti</Link></li></ul></div>
        </div>
        <div className="foot-bottom">
          <p className="foot-copy">© 2025 La Perla Eşarp & Aksesuar · Tüm hakları saklıdır</p>
          <div className="foot-pays"><span className="fpay">iyzico</span><span className="fpay">Visa</span><span className="fpay">Mastercard</span><span className="fpay">Havale</span></div>
        </div>
      </footer>

      <a href="https://wa.me/900000000000" className="fwa" target="_blank" rel="noopener noreferrer">{WA_SVG(28)}</a>

      {/* Product Modal */}
      <div className={`modal-bg ${modalData ? 'open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) closeModal() }} role="presentation">
        <div className="modal-box">
          <button className="modal-close" onClick={closeModal} type="button">✕</button>
          <div className="modal-img-area" style={{ position: 'relative' }}>
            {modalData?.imageUrl ? (
              <img src={modalData.imageUrl} alt={modalData.name} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }} />
            ) : (
              <span>{modalData?.name || 'Ürün Fotoğrafı'}</span>
            )}
          </div>
          <div className="modal-content">
            <div>
              <p className="modal-brand">{modalData?.brand}</p>
              <h2 className="modal-name">{modalData?.name}</h2>
              <p className="modal-desc">{modalData?.desc}</p>
              <div className="modal-price">{modalData ? fmtPrice(modalData.price) : ''}</div>
            </div>
            <div className="modal-btns">
              <button className="modal-add" onClick={handleModalAdd} type="button">Sepete Ekle</button>
              <a href="https://wa.me/900000000000" className="modal-wa" target="_blank" rel="noopener noreferrer" onClick={closeModal}>{WA_SVG(18)} WhatsApp Sipariş</a>
            </div>
          </div>
        </div>
      </div>

      {/* Cart Sidebar */}
      <div className={`cart-overlay ${isCartOpen ? 'open' : ''}`} id="cartOverlay" onClick={closeCart} />
      <div className={`cart-sidebar ${isCartOpen ? 'open' : ''}`} id="cartSidebar">
        <div className="cart-head">
          <h3 className="cart-title-t">Sepetim</h3>
          <button className="cart-close" onClick={closeCart} type="button">✕</button>
        </div>
        <div className="cart-body">
          {cart.length === 0 ? (
            <div className="cart-empty"><span style={{ fontSize: '44px' }}>🛍️</span><p>Sepetin boş</p><p style={{ fontSize: '11px', opacity: 0.5 }}>Ürün eklemek için alışverişe başla</p></div>
          ) : (
            <div>
              {cart.map((it, i) => (
                <div key={i} className="cart-item">
                  <div className="cart-item-img">
                    {it.imageUrl ? (
                      <img src={it.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      '🛍️'
                    )}
                  </div>
                  <div className="cart-item-info">
                    <p className="cart-item-name">{it.name}{it.quantity > 1 ? ` × ${it.quantity}` : ''}</p>
                    <p className="cart-item-price">{fmtPrice(it.price * it.quantity)}</p>
                  </div>
                  <button className="cart-remove" onClick={() => removeCart(i)} type="button">✕</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="cart-foot">
          <div className="cart-total-row"><span>Toplam</span><span>{fmtPrice(total)}</span></div>
          <Link href="/sepet" className="cart-checkout" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', color: 'inherit' }} onClick={closeCart}>
            Ödemeye Geç
          </Link>
          <a href="https://wa.me/900000000000" className="cart-wa-btn" target="_blank" rel="noopener noreferrer">{WA_SVG(18)} WhatsApp ile Sipariş Ver</a>
        </div>
      </div>
    </>
  )
}
