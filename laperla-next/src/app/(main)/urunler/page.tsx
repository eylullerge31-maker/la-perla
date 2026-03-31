'use client'

import { useEffect, useState } from 'react'
import type { ProductCard } from '@/types/product'
import { getProductFilterOptions } from '@/lib/api/categories'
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

export default function UrunlerPage() {
  const [products, setProducts] = useState<ProductCard[]>(DEFAULT_PRODUCTS)
  const [filter, setFilter] = useState<string>('all')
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
    fetch('/api/public/products?mode=all')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: ProductCard[]) => {
        if (Array.isArray(data) && data.length > 0) setProducts(data)
      })
      .catch(() => {})
    getProductFilterOptions().then(setFilterChips)
  }, [])

  function fmt(n: number) {
    return n.toLocaleString('tr-TR') + ' ₺'
  }

  const filtered = filter === 'all' ? products : products.filter(p => p.cat === filter)

  return (
    <section className="prod-sec" style={{ paddingTop: 40 }}>
      <div className="sec-head">
        <span className="sec-tag">✦ Tüm Ürünler</span>
        <h2 className="sec-title">Ürün <em className="sec-em">Kataloğu</em></h2>
        <div className="sec-line"></div>
      </div>
      <div className="filter-bar">
        {filterChips.map(({ value: v, label: l }) => (
          <button key={v} className={`fbtn ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)} type="button">{l}</button>
        ))}
      </div>
      <div className="pgrid">
        {filtered.map((p, i) => (
          <div key={i} className="pcard" data-cat={p.cat} onClick={() => openModal({ name: p.name, brand: p.brand, price: p.price, desc: p.desc, imageUrl: p.imageUrl, productId: p.id, slug: p.slug })} role="button" tabIndex={0}>
            <div className="pimg" style={{background: p.bg, position: 'relative'}}>
              {p.imageUrl ? <img src={p.imageUrl} alt={p.name} style={{width:'100%',height:'100%',objectFit:'cover'}} /> : 'Ürün Fotoğrafı'}
              {p.badge && <span className={`pbadge ${p.badgeNew ? 'pbadge-new' : 'pbadge-sale'}`}>{p.badge}</span>}
              {p.id && (
                <span style={{ position: 'absolute', top: 8, right: 8, zIndex: 2 }}>
                  <FavoriteButton productId={p.id} />
                </span>
              )}
              <button className="padd-hover" onClick={(e) => { e.stopPropagation(); addCart({ name: p.name, brand: p.brand, price: p.price, imageUrl: p.imageUrl, productId: p.id, slug: p.slug }); openCart() }} type="button">Sepete Ekle</button>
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
                <button className="padd-btn" onClick={(e) => { e.stopPropagation(); addCart({ name: p.name, brand: p.brand, price: p.price, imageUrl: p.imageUrl, productId: p.id, slug: p.slug }); openCart() }} type="button">+</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
