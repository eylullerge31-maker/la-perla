'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import ProductEditor from '@/components/admin/ProductEditor'

export default function AdminUrunDuzenlePage() {
  const params = useParams()
  const id = params.id as string

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Link href="/admin/urunler" style={{ fontSize: 13, color: '#a85a5a' }}>
          ← Ürünler
        </Link>
      </div>
      <h1 className="admin-title">Ürün düzenle</h1>
      <ProductEditor productId={id} />
    </>
  )
}
