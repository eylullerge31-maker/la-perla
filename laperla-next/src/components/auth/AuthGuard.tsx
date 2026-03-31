'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

interface AuthGuardProps {
  children: React.ReactNode
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace(`/giris?redirect=${encodeURIComponent(pathname || '/hesabim')}`)
    }
  }, [user, loading, router, pathname])

  if (loading) {
    return (
      <div className="prod-sec" style={{ paddingTop: 80, textAlign: 'center' }}>
        <p>Yükleniyor...</p>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return <>{children}</>
}
