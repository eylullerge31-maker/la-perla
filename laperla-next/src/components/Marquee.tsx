export default function Marquee() {
  const text = "✦ İpek Eşarp ✦ Pashmina ✦ Şal ✦ Çanta ✦ Takı ✦ Aksesuar ✦ Mihrie ✦ Coach ✦ Guess ✦ Calvin Klein ✦";
  return (
    <div className="mq-wrap">
      <div className="mq-track">
        <span>{text}</span>
        <span>{text}</span>
      </div>
    </div>
  );
}
