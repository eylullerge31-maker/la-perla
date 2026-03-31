import Link from "next/link";

const WHATSAPP = "https://wa.me/900000000000";

export default function Footer() {
  return (
    <footer>
      <div className="foot-inner">
        <Link href="#" className="foot-logo">La Perla</Link>
        <div className="foot-links">
          <Link href="#kategoriler">Kategoriler</Link>
          <Link href="#urunler">Ürünler</Link>
          <Link href="#magaza">Mağaza</Link>
          <Link href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</Link>
        </div>
        <p className="foot-copy">© 2025 La Perla Eşarp & Aksesuar — Tüm hakları saklıdır</p>
        <div className="foot-pay">Ödeme: Kredi Kartı · Havale · Kapıda Ödeme</div>
      </div>
    </footer>
  );
}
