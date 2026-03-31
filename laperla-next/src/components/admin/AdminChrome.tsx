'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: '📊' },
  { href: '/admin/urunler', label: 'Ürünler', icon: '📦' },
  { href: '/admin/siparisler', label: 'Siparişler', icon: '🛍️' },
  { href: '/admin/stok', label: 'Stok', icon: '📋' },
  { href: '/admin/musteriler', label: 'Müşteriler', icon: '👥' },
  { href: '/admin/icerik', label: 'İçerik', icon: '✏️' },
  { href: '/admin/kuponlar', label: 'Kuponlar', icon: '🏷️' },
]

export default function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  if (pathname === '/admin/giris') {
    return <>{children}</>
  }

  const onSignOut = async () => {
    await signOut()
    window.location.href = '/admin/giris'
  }

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <>
      {NAV.map((item) => {
        const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? 'active' : ''}
            onClick={onNavigate}
          >
            {item.icon} {item.label}
          </Link>
        )
      })}
      <Link href="/" onClick={onNavigate} style={{ marginTop: 16, opacity: 0.75 }}>
        ← Siteye dön
      </Link>
    </>
  )

  return (
    <div className="admin-root">
      <aside className="admin-sidebar">
        <div className="admin-brand">LA PERLA</div>
        <nav>
          <NavLinks />
        </nav>
        <div style={{ marginTop: 'auto', padding: '20px 22px' }}>
          <button
            type="button"
            onClick={onSignOut}
            className="admin-btn admin-btn-outline"
            style={{ width: '100%', color: '#fff', borderColor: 'rgba(255,255,255,.35)' }}
          >
            Çıkış
          </button>
        </div>
      </aside>

      <div className="admin-mobile-nav">
        <span style={{ fontWeight: 600 }}>Admin</span>
        <button type="button" className="admin-btn admin-btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)' }} onClick={() => setMenuOpen((o) => !o)}>
          Menü
        </button>
      </div>
      {menuOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            top: 48,
            background: '#7a3a3a',
            zIndex: 40,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <NavLinks onNavigate={() => setMenuOpen(false)} />
        </div>
      )}

      <div className="admin-main">
        <header className="admin-top">
          <span style={{ color: '#a85a5a' }}>Yönetim paneli</span>
          <span style={{ fontSize: 12 }}>La Perla Eşarp &amp; Aksesuar</span>
        </header>
        <div className="admin-body">{children}</div>
      </div>
    </div>
  )
}
