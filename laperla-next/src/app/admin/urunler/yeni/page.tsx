import Link from 'next/link'
import ProductEditor from '@/components/admin/ProductEditor'

export default function AdminUrunYeniPage() {
  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Link href="/admin/urunler" style={{ fontSize: 13, color: '#a85a5a' }}>
          ← Ürünler
        </Link>
      </div>
      <h1 className="admin-title">Yeni ürün</h1>
      <ProductEditor />
    </>
  )
}
