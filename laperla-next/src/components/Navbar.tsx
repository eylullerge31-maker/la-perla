"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";

const WHATSAPP = "https://wa.me/900000000000";

export default function Navbar() {
  const { cart, openCart } = useCart();

  return (
    <nav>
      <Link href="#" className="nav-logo">La Perla</Link>
      <div className="nav-links">
        <Link href="#kategoriler">Kategoriler</Link>
        <Link href="#urunler">Ürünler</Link>
        <Link href="#magaza">Mağaza</Link>
        <button className="cart-nav-btn" onClick={openCart} title="Sepet">
          🛒 <span>{cart.length}</span>
        </button>
        <Link href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="wa-btn">
          WhatsApp
        </Link>
      </div>
    </nav>
  );
}
