import { Suspense } from 'react'
import AdminGirisForm from './AdminGirisForm'

export default function AdminGirisPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Yükleniyor…</div>}>
      <AdminGirisForm />
    </Suspense>
  )
}
