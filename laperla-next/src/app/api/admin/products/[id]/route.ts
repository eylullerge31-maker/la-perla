import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/require-admin'
import { productFormSchema } from '@/lib/admin/product-schema'

export const dynamic = 'force-dynamic'

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id: productId } = await ctx.params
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
  const { data: other } = await auth.adminClient
    .from('products')
    .select('id')
    .eq('slug', v.slug.trim())
    .neq('id', productId)
    .maybeSingle()
  if (other) {
    return NextResponse.json({ error: 'Bu slug başka üründe kullanılıyor' }, { status: 409 })
  }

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

  const { error } = await auth.adminClient.from('products').update(payload).eq('id', productId)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
