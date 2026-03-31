'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import AuthGuard from '@/components/auth/AuthGuard'
import { useAuth } from '@/context/AuthContext'
import SiteLayout from '@/components/layout/SiteLayout'

const SIDEBAR_LINKS = [
  { href: '/hesabim', label: 'Özet' },
  { href: '/hesabim/siparislerim', label: 'Siparişlerim' },
  { href: '/hesabim/adreslerim', label: 'Adreslerim' },
  { href: '/hesabim/favorilerim', label: 'Favorilerim' },
  { href: '/hesabim/profilim', label: 'Profilim' },
]

function isActive(pathname: string, href: string) {
  if (href === '/hesabim') return pathname === '/hesabim'
  return pathname === href || pathname.startsWith(href + '/')
}

export default function HesabimLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  const SidebarContent = () => (
    <>
      <div className="dash-sidebar-head">
        <span className="sec-tag">✦ Hesabım</span>
      </div>
      <nav className="dash-nav">
        {SIDEBAR_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`dash-nav-link ${isActive(pathname, l.href) ? 'active' : ''}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <HesabimSignOut />
    </>
  )

  return (
    <SiteLayout>
      <AuthGuard>
        <div className="dash-wrap">
          <aside className="dash-sidebar dash-sidebar-desktop">
            <SidebarContent />
          </aside>
          <button
            type="button"
            className="dash-hamburger"
            onClick={() => setDrawerOpen(true)}
            aria-label="Menüyü aç"
          >
            <span /><span /><span />
          </button>
          <div
            className={`dash-drawer-overlay ${drawerOpen ? 'open' : ''}`}
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <aside className={`dash-drawer ${drawerOpen ? 'open' : ''}`}>
            <div className="dash-drawer-header">
              <span className="sec-tag">✦ Hesabım</span>
              <button type="button" className="dash-drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Kapat">
                ×
              </button>
            </div>
            <SidebarContent />
          </aside>
          <div className="dash-content">{children}</div>
        </div>
      </AuthGuard>
    </SiteLayout>
  )
}

function HesabimSignOut() {
  const auth = useAuth()
  if (!auth) return null
  return (
    <div className="dash-signout">
      <button type="button" onClick={() => auth.signOut()} className="dash-signout-btn">
        Çıkış Yap
      </button>
    </div>
  )
}
