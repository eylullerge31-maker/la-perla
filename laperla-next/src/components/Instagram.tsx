const INSTAGRAM_URL = "https://instagram.com/laperla_esarp";

const gradients = [
  "linear-gradient(135deg,#E09C9B,#F5E0E0)",
  "linear-gradient(135deg,#C47878,#E09C9B)",
  "linear-gradient(135deg,#A85A5A,#C47878)",
  "linear-gradient(135deg,#C9A84C,#E2C97E)",
  "linear-gradient(135deg,#7A3A3A,#A85A5A)",
  "linear-gradient(135deg,#E09C9B,#F5E0E0)",
];

export default function Instagram() {
  return (
    <section className="insta-sec">
      <h2 className="sec-title">@laperla_esarp Instagram</h2>
      <div className="insta-grid">
        {gradients.map((g, i) => (
          <a key={i} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="insta-item" style={{ background: g }} />
        ))}
      </div>
    </section>
  );
}
