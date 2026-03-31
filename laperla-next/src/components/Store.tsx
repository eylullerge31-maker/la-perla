import Link from "next/link";

const WHATSAPP = "https://wa.me/900000000000";

export default function Store() {
  return (
    <section className="store-sec" id="magaza">
      <h2 className="sec-title">Mağazamız</h2>
      <div className="store-wrap">
        <div className="store-info">
          <h3>Adres</h3>
          <p>Mağaza adresiniz buraya<br />İlçe, Şehir</p>
          <h3>Çalışma Saatleri</h3>
          <p>Pazartesi - Cumartesi: 10:00 - 20:00<br />Pazar: 11:00 - 18:00</p>
          <h3>İletişim</h3>
          <p>
            <a href="tel:900000000000">0 (XXX) XXX XX XX</a>
            <br />
            <Link href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="wa-btn">
              WhatsApp ile Ulaşın
            </Link>
          </p>
        </div>
        <div
          className="store-map"
          style={{
            background: "linear-gradient(135deg,#E09C9B,#F5E0E0)",
            borderRadius: "16px",
            minHeight: "320px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--brown-mid)",
          }}
        >
          Google Maps buraya eklenecek
        </div>
      </div>
    </section>
  );
}
