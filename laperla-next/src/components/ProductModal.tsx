"use client";

import { useModal } from "@/context/ModalContext";
import { useCart } from "@/context/CartContext";

export default function ProductModal() {
  const { modalData, isOpen, closeModal } = useModal();
  const { addCart, fmt } = useCart();

  const handleAdd = () => {
    if (modalData) {
      addCart({
        name: modalData.name,
        brand: modalData.brand,
        price: modalData.price,
        imageUrl: modalData.imageUrl,
        productId: modalData.productId,
        slug: modalData.slug,
      });
      closeModal();
    }
  };

  return (
    <div
      className={`modal-bg ${isOpen ? "open" : ""}`}
      onClick={(e) => e.target === e.currentTarget && closeModal()}
      role="presentation"
    >
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={closeModal} type="button">×</button>
        <div
          className="modal-left"
          style={{ background: "linear-gradient(135deg,#E09C9B,#F5E0E0)", minHeight: "320px", borderRadius: "16px" }}
        />
        <div className="modal-right">
          <p className="modal-brand">{modalData?.brand?.toUpperCase() ?? "MARKA"}</p>
          <h2 className="modal-name">{modalData?.name ?? "Ürün Adı"}</h2>
          <p className="modal-desc">{modalData?.desc ?? "Açıklama"}</p>
          <p className="modal-price">{modalData ? fmt(modalData.price) : "0 ₺"}</p>
          <button className="wa-full" onClick={handleAdd} type="button">Sepete Ekle</button>
        </div>
      </div>
    </div>
  );
}
