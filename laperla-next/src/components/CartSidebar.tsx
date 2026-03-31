"use client";

import { useCart } from "@/context/CartContext";

export default function CartSidebar() {
  const { cart, isCartOpen, closeCart, removeCart, total, fmt } = useCart();

  return (
    <>
      <div
        className={`cart-overlay ${isCartOpen ? "open" : ""}`}
        onClick={closeCart}
        role="presentation"
      />
      <div className={`cart-sidebar ${isCartOpen ? "open" : ""}`}>
        <div className="cart-header">
          <h3>Sepetim</h3>
          <button className="cart-close" onClick={closeCart} type="button">×</button>
        </div>
        <div className="cart-items">
          {cart.length === 0 ? (
            <p style={{ color: "var(--brown-mid)", padding: "20px 0" }}>Sepetiniz boş.</p>
          ) : (
            cart.map((item, i) => (
              <div key={i} className="cart-item">
                <div>
                  <strong>{item.name}</strong>
                  <br />
                  <small>{fmt(item.price)}</small>
                </div>
                <button onClick={() => removeCart(i)} type="button">Sil</button>
              </div>
            ))
          )}
        </div>
        <div className="cart-foot">
          <p className="cart-total">Toplam: <span>{fmt(total)}</span></p>
          <button className="btn-gold wa-full" onClick={closeCart} type="button">Ödemeye Geç</button>
        </div>
      </div>
    </>
  );
}
