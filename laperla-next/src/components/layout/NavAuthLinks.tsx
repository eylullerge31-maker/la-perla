'use client'

import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { userIsAdmin } from '@/lib/admin'

export default function NavAuthLinks() {
  const { user, loading } = useAuth()

  if (loading) return null

  if (user) {
    return (
      <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {userIsAdmin(user) && (
          <Link href="/admin" className="nav-auth-link">
            Yönetim
          </Link>
        )}
        <Link href="/hesabim" className="nav-auth-link">
          Hesabım
        </Link>
      </span>
    )
  }

  return (
    <Link href="/giris" className="nav-auth-link">
      Giriş Yap
    </Link>
  )
}
