import Link from 'next/link'

export default function NotFound() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center' }}>
      <h1 style={{ fontFamily: 'Cormorant Garamond', fontSize: 72, color: 'var(--brown)', marginBottom: 16 }}>404</h1>
      <p style={{ fontSize: 18, color: 'var(--rose-dark)', marginBottom: 24 }}>Sayfa bulunamadı</p>
      <Link href="/" className="btn-gold" style={{ textDecoration: 'none', color: 'inherit' }}>Ana Sayfaya Dön</Link>
    </div>
  )
}
