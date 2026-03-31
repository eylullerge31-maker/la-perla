'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { ProductCard } from '@/types/product'
import { getCategoryTiles, getProductFilterOptions, homeCategoryTilesFallback, type CategoryTile } from '@/lib/api/categories'
import { useCart } from '@/context/CartContext'
import { useModal } from '@/context/ModalContext'
import FavoriteButton from '@/components/product/FavoriteButton'

const DEFAULT_PRODUCTS: ProductCard[] = [
  {cat:'esarp',brand:'Mihrie',name:'Desenli İpek Eşarp',desc:'90×90cm · İpek',price:890,oldPrice:1200,badge:'Yeni',badgeNew:true,bg:'linear-gradient(160deg,#E8B4B833,#C9906066)'},
  {cat:'canta',brand:'Coach',name:'Signature Tote',desc:'Büyük Boy · Siyah',price:4500,bg:'linear-gradient(160deg,#C4787833,#E09C9B66)'},
  {cat:'esarp',brand:'La Perla',name:'Pashmina Büyük Şal',desc:'70×180cm · Çok Renk',price:650,oldPrice:850,badge:'İndirim',badgeNew:false,bg:'linear-gradient(160deg,#F5C4C433,#E09C9B66)'},
  {cat:'taki',brand:'La Perla',name:'Altın Bileklik Seti',desc:"5'li Set · Altın Kaplama",price:380,badge:'Yeni',badgeNew:true,bg:'linear-gradient(160deg,#C9A84C33,#C4787866)'},
  {cat:'canta',brand:'Guess',name:'Logo Omuz Çantası',desc:'Orta Boy · Gri',price:3200,bg:'linear-gradient(160deg,#A85A5A33,#E09C9B66)'},
  {cat:'esarp',brand:'Mihrie',name:'Çiçekli İpek Eşarp',desc:'90×90cm · Pembe Tonlar',price:950,badge:'Yeni',badgeNew:true,bg:'linear-gradient(160deg,#F5C4C433,#E09C9B66)'},
  {cat:'aksesuar',brand:'La Perla',name:'Fiyonklu Şapka',desc:'Bej · Kadife Kurdele',price:420,bg:'linear-gradient(160deg,#C9A84C22,#E09C9B55)'},
  {cat:'canta',brand:'Calvin Klein',name:'Logo Deri Cüzdan',desc:'Siyah · CK Logo',price:1800,bg:'linear-gradient(160deg,#B4686833,#C4787866)'},
]

const WA_SVG = (size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="white">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
)

export default function HomePage() {
  const [products, setProducts] = useState<ProductCard[]>(DEFAULT_PRODUCTS)
  const [categoryTiles, setCategoryTiles] = useState<CategoryTile[]>(homeCategoryTilesFallback)
  const [filterChips, setFilterChips] = useState<{ value: string; label: string }[]>([
    { value: 'all', label: 'Tümü' },
    { value: 'esarp', label: 'Eşarplar' },
    { value: 'canta', label: 'Çantalar' },
    { value: 'taki', label: 'Takılar' },
    { value: 'aksesuar', label: 'Aksesuar' },
  ])
  const { addCart, openCart } = useCart()
  const { openModal } = useModal()

  useEffect(() => {
    fetch('/api/public/products?mode=home&limit=8')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: ProductCard[]) => {
        if (Array.isArray(data) && data.length > 0) setProducts(data)
      })
      .catch(() => {})
    getCategoryTiles().then(setCategoryTiles)
    getProductFilterOptions().then(setFilterChips)
  }, [])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible') }),
      { threshold: 0.06 }
    )
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [])

  function fmt(n: number) {
    return n.toLocaleString('tr-TR') + ' ₺'
  }

  function filterProd(cat: string) {
    document.querySelectorAll('.fbtn').forEach(b => b.classList.remove('active'))
    document.querySelector(`[data-filter="${cat}"]`)?.classList.add('active')
    document.querySelectorAll('.pcard').forEach((c: Element) => {
      const card = c as HTMLElement
      card.style.display = (cat === 'all' || card.dataset.cat === cat) ? '' : 'none'
    })
  }

  const handleAddCart = (p: ProductCard) => {
    addCart({
      name: p.name,
      brand: p.brand,
      price: p.price,
      imageUrl: p.imageUrl,
      productId: p.id,
      slug: p.slug,
    })
    openCart()
  }

  const handleOpenModal = (p: ProductCard) => {
    openModal({
      name: p.name,
      brand: p.brand,
      price: p.price,
      desc: p.desc,
      imageUrl: p.imageUrl,
      productId: p.id,
      slug: p.slug,
    })
  }

  return (
    <>
      <section className="hero">
        <div className="hero-arcs">
          <div className="hero-arc hero-arc1"></div>
          <div className="hero-arc hero-arc2"></div>
          <div className="hero-arc hero-arc3"></div>
        </div>
        <div className="hero-left">
          <span className="hero-tag">✦ Yeni Sezon Koleksiyonu</span>
          <h1 className="hero-title">Zarafetin<br/><em className="hero-em">Dokunuşu</em></h1>
          <p className="hero-sub">İpek eşarplar, tasarım çantalar<br/>& özel aksesuarlar</p>
          <div className="hero-btns">
            <Link href="/urunler" className="btn-gold" style={{ textDecoration: 'none', color: 'inherit' }}>Alışverişe Başla →</Link>
            <button className="btn-out" onClick={() => document.getElementById('kategoriler')?.scrollIntoView({ behavior: 'smooth' })} type="button">Koleksiyonu Gör</button>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><span className="hero-stat-num">500+</span><span className="hero-stat-label">Ürün Çeşidi</span></div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat"><span className="hero-stat-num">10+</span><span className="hero-stat-label">Yıllık Tecrübe</span></div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat"><span className="hero-stat-num">5K+</span><span className="hero-stat-label">Mutlu Müşteri</span></div>
          </div>
          <div className="hero-brands">
            <span className="hero-brand-label">Markalar</span>
            <div className="hero-brand-tags">
              <span>Mihrie</span><span>Coach</span><span>Guess</span><span>Calvin Klein</span>
            </div>
          </div>
        </div>
        <div className="hero-right">
          <div className="hero-img-card hc1">
            <img src="/hero-esarp.jpg" alt="Eşarp" />
          </div>
          <div className="hero-img-card hc2">
            <img src="/hero-canta.jpg" alt="Çanta" />
          </div>
          <div className="hero-img-card hc3">
            <img src="/hero-taki.jpg" alt="Takı" />
          </div>
        </div>
      </section>

      <div className="mq-wrap">
        <div className="mq-inner">
          {['🧣 Mihrie İpek','👜 Coach','💼 Guess','✨ Calvin Klein','💍 Özel Takılar','🧣 Hermès Şal','🆕 Yeni Koleksiyon','🚚 Ücretsiz Kargo',
            '🧣 Mihrie İpek','👜 Coach','💼 Guess','✨ Calvin Klein','💍 Özel Takılar','🧣 Hermès Şal','🆕 Yeni Koleksiyon','🚚 Ücretsiz Kargo'
          ].map((t, i) => <span className="mq-item" key={i}><span className="mq-dot"></span>{t}</span>)}
        </div>
      </div>

      <section className="cats-sec reveal" id="kategoriler">
        <div className="sec-head">
          <span className="sec-tag">✦ Kategoriler</span>
          <h2 className="sec-title">Ne <em className="sec-em">Arıyorsunuz?</em></h2>
          <div className="sec-line"></div>
        </div>
        <div className="cats-grid">
          {categoryTiles.map((c, i) => (
            <Link href="/urunler" key={c.slug || i} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="cat">
                <div
                  className="cat-bg"
                  style={
                    c.imageUrl
                      ? {
                          backgroundImage: `linear-gradient(180deg, rgba(0,0,0,.2), rgba(0,0,0,.45)), url(${c.imageUrl})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : { background: c.gradient }
                  }
                />
                <div className="cat-ov">
                  <div className="cat-emoji">{c.emoji}</div>
                  <div className="cat-name">{c.name}</div>
                  <div className="cat-sub">{c.description || '\u00a0'}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="prod-sec reveal" id="urunler">
        <div className="sec-head">
          <span className="sec-tag">✦ Öne Çıkanlar</span>
          <h2 className="sec-title">Seçili <em className="sec-em">Ürünler</em></h2>
          <div className="sec-line"></div>
        </div>
        <div className="filter-bar">
          {filterChips.map(({ value: v, label: l }) => (
            <button key={v} className={`fbtn${v === 'all' ? ' active' : ''}`} data-filter={v} onClick={() => filterProd(v)} type="button">{l}</button>
          ))}
        </div>
        <div className="pgrid">
          {products.map((p, i) => (
            <div key={i} className="pcard" data-cat={p.cat} onClick={() => handleOpenModal(p)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && handleOpenModal(p)}>
              <div className="pimg" style={{background: p.bg, position: 'relative'}}>
                {p.imageUrl ? <img src={p.imageUrl} alt={p.name} style={{width:'100%',height:'100%',objectFit:'cover'}} /> : 'Ürün Fotoğrafı'}
                {p.badge && <span className={`pbadge ${p.badgeNew ? 'pbadge-new' : 'pbadge-sale'}`}>{p.badge}</span>}
                {p.id && (
                  <span style={{ position: 'absolute', top: 8, right: 8, zIndex: 2 }}>
                    <FavoriteButton productId={p.id} />
                  </span>
                )}
                <button className="padd-hover" onClick={(e) => { e.stopPropagation(); handleAddCart(p) }} type="button">Sepete Ekle</button>
              </div>
              <div className="pinfo">
                <p className="pbrand">{p.brand}</p>
                <h3 className="pname">{p.name}</h3>
                <p className="pdesc">{p.desc}</p>
                <div className="pfoot">
                  <div>
                    {p.oldPrice && <span className="pold">{fmt(p.oldPrice)}</span>}
                    <span className="pprice">{fmt(p.price)}</span>
                  </div>
                  <button className="padd-btn" onClick={(e) => { e.stopPropagation(); handleAddCart(p) }} type="button">+</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="feats reveal">
        <div className="feat"><div className="feat-icon">🚚</div><h4 className="feat-title">Hızlı Teslimat</h4><p className="feat-text">Türkiye geneli 1-3 iş günü kapı kapı teslimat</p></div>
        <div className="feat"><div className="feat-icon">🔒</div><h4 className="feat-title">Güvenli Ödeme</h4><p className="feat-text">iyzico SSL güvencesiyle korumalı ödeme</p></div>
        <div className="feat"><div className="feat-icon">🔄</div><h4 className="feat-title">Kolay İade</h4><p className="feat-text">14 gün içinde ücretsiz iade hakkı</p></div>
        <div className="feat">
          <div style={{width:'48px',height:'48px',background:'#25D366',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 14px'}}>
            {WA_SVG(26)}
          </div>
          <h4 className="feat-title">WhatsApp Destek</h4>
          <p className="feat-text">7/24 WhatsApp ile hızlı yanıt</p>
        </div>
      </div>

      <section className="insta-sec reveal">
        <div className="sec-head">
          <span className="sec-tag">✦ @laperla_esarp</span>
          <h2 className="sec-title">Instagram&apos;da <em className="sec-em">Takip Et</em></h2>
          <div className="sec-line"></div>
        </div>
        <div className="insta-grid">
          {[
            'linear-gradient(135deg,#E09C9B,#F5C4C4)',
            'linear-gradient(135deg,#7A3A3A,#C9A84C)',
            'linear-gradient(135deg,#F5C4C4,#E09C9B)',
            'linear-gradient(135deg,#A85A5A,#E09C9B)',
            'linear-gradient(135deg,#E09C9B,#B46868)',
            'linear-gradient(135deg,#C47878,#F5C4C4)',
          ].map((bg, i) => <div key={i} className="insta-item" style={{background: bg}}>📸</div>)}
        </div>
        <div style={{textAlign:'center'}}>
          <a href="https://www.instagram.com/laperla_esarp" className="insta-follow" target="_blank" rel="noopener noreferrer">📷 &nbsp; Instagram&apos;ı Takip Et</a>
        </div>
        <div style={{height:'60px'}}></div>
      </section>

      <section className="store-sec reveal" id="magaza">
        <div>
          <span style={{fontSize:'9px',letterSpacing:'3px',color:'var(--gold)',textTransform:'uppercase',display:'block',marginBottom:'12px',fontWeight:300}}>✦ Mağazamız</span>
          <h2 className="store-title">Bizi <em className="store-em">Ziyaret</em><br/>Edin</h2>
          <div className="store-det"><div className="store-ico">📍</div><div><p className="store-h4">Adres</p><p className="store-p">Mağaza adresiniz buraya<br/>İlçe, Şehir</p></div></div>
          <div className="store-det"><div className="store-ico">🕐</div><div><p className="store-h4">Çalışma Saatleri</p><p className="store-p">Hafta içi: 09:00–20:00<br/>Cumartesi: 09:00–21:00 · Pazar: 11:00–18:00</p></div></div>
          <div className="store-det"><div className="store-ico">📞</div><div><p className="store-h4">Telefon & WhatsApp</p><p className="store-p">+90 XXX XXX XX XX</p></div></div>
          <div className="store-btns">
            <a href="https://wa.me/900000000000" className="wa-full" target="_blank" rel="noopener noreferrer">{WA_SVG(18)} WhatsApp Destek Hattı</a>
            <Link href="/magaza" className="map-btn" style={{textDecoration:'none',color:'inherit'}}>📍 Yol Tarifi</Link>
          </div>
        </div>
        <div className="store-map">
          <span style={{fontSize:'36px'}}>📍</span>
          <p className="store-map-p">Google Maps buraya eklenecek</p>
        </div>
      </section>
    </>
  )
}
