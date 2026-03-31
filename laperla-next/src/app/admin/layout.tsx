import type { ReactNode } from 'react'
import AdminChrome from '@/components/admin/AdminChrome'
import './admin-shell.css'

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminChrome>{children}</AdminChrome>
}
