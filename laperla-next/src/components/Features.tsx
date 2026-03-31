const features = [
  { icon: "🚚", title: "Ücretsiz Kargo", text: "250 ₺ üzeri siparişlerde" },
  { icon: "↩️", title: "Kolay İade", text: "14 gün içinde iade" },
  { icon: "💬", title: "WhatsApp Destek", text: "7/24 müşteri hizmeti" },
  { icon: "✨", title: "Orijinal Ürün", text: "Garantili orijinallik" },
];

export default function Features() {
  return (
    <div className="feats">
      {features.map((f) => (
        <div key={f.title} className="feat">
          <span className="feat-icon">{f.icon}</span>
          <h4>{f.title}</h4>
          <p>{f.text}</p>
        </div>
      ))}
    </div>
  );
}
