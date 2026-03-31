import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/require-admin'
import { productFormSchema } from '@/lib/admin/product-schema'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Geçersiz JSON' }, { status: 400 })
  }

  const parsed = productFormSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 })
  }

  const v = parsed.data
  const payload = {
    name: v.name.trim(),
    slug: v.slug.trim(),
    brand: v.brand?.trim() || null,
    description: v.description?.trim() || null,
    price: v.price,
    old_price: v.old_price,
    category: v.category,
    badge: v.badge,
    stock: v.stock,
    is_active: v.is_active,
    is_featured: v.is_featured,
    bg_gradient: v.bg_gradient?.trim() || null,
    updated_at: new Date().toISOString(),
  }

  const { data: dup } = await auth.adminClient.from('products').select('id').eq('slug', payload.slug).maybeSingle()
  if (dup) {
    return NextResponse.json({ error: 'Bu slug kullanılıyor' }, { status: 409 })
  }

  const { data: ins, error } = await auth.adminClient.from('products').insert(payload).select('id').single()
  if (error || !ins) {
    return NextResponse.json({ error: error?.message || 'Kayıt başarısız' }, { status: 500 })
  }

  return NextResponse.json({ id: (ins as { id: string }).id })
}
