import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-left">
        <p className="hero-tag">✦ Yeni Sezon Koleksiyonu</p>
        <h1 className="hero-title">Zarafetin <em>Dokunuşu</em></h1>
        <p className="hero-sub">İpek eşarplar, şallar ve özenle seçilmiş aksesuarlarla stilinize değer katın.</p>
        <div className="hero-btns">
          <Link href="#urunler" className="btn-gold">Koleksiyonu Keşfet</Link>
          <Link href="#magaza" className="btn-out">Mağazayı Ziyaret Et</Link>
        </div>
        <div className="hero-stats">500+ Ürün · 10+ Yıl · 5K+ Müşteri</div>
        <div className="hero-brands">Mihrie · Coach · Guess · Calvin Klein</div>
      </div>
      <div className="hero-right">
        <div className="hc hc1" style={{ background: "linear-gradient(135deg,#C47878 0%,#E09C9B 100%)" }} />
        <div className="hc hc2" style={{ background: "linear-gradient(135deg,#A85A5A 0%,#C47878 100%)" }} />
        <div className="hc hc3" style={{ background: "linear-gradient(135deg,#E09C9B 0%,#F5E0E0 100%)" }} />
      </div>
    </section>
  );
}
