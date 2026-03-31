import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/require-admin'
import { PRODUCTS_BUCKET } from '@/lib/storage'

export const dynamic = 'force-dynamic'

async function syncPrimaryImageUrl(
  adminClient: import('@supabase/supabase-js').SupabaseClient,
  productId: string
) {
  const { data: rows } = await adminClient
    .from('product_images')
    .select('url, is_primary, sort_order')
    .eq('product_id', productId)
    .order('sort_order', { ascending: true })

  const list = (rows || []) as { url: string; is_primary: boolean | null }[]
  const primary = list.find((r) => r.is_primary) || list[0]
  const url = primary?.url ?? null
  await adminClient
    .from('products')
    .update({ image_url: url, updated_at: new Date().toISOString() })
    .eq('id', productId)
}

function storagePathFromPublicUrl(url: string): string | null {
  const marker = `/object/public/${PRODUCTS_BUCKET}/`
  const i = url.indexOf(marker)
  if (i === -1) return null
  try {
    return decodeURIComponent(url.slice(i + marker.length))
  } catch {
    return null
  }
}

/** Çoklu dosya: FormData file alanları + existingImageCount (birincil görsel için) */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id: productId } = await ctx.params
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response

  const { data: prod } = await auth.adminClient.from('products').select('id').eq('id', productId).maybeSingle()
  if (!prod) {
    return NextResponse.json({ error: 'Ürün bulunamadı' }, { status: 404 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'FormData bekleniyor' }, { status: 400 })
  }

  const existing = Math.max(0, Number(formData.get('existingImageCount') || '0'))
  const files = formData.getAll('file').filter((x): x is File => x instanceof File && x.size > 0)

  if (files.length === 0) {
    return NextResponse.json({ error: 'Dosya yok' }, { status: 400 })
  }

  const maxBytes = 8 * 1024 * 1024
  let sortBase =
    (
      await auth.adminClient
        .from('product_images')
        .select('sort_order')
        .eq('product_id', productId)
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle()
    ).data?.sort_order ?? -1

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    if (file.size > maxBytes) {
      return NextResponse.json({ error: `Dosya çok büyük: ${file.name}` }, { status: 400 })
    }
    const path = `${productId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const buf = Buffer.from(await file.arrayBuffer())
    const { error: upErr } = await auth.adminClient.storage.from(PRODUCTS_BUCKET).upload(path, buf, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    })
    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 500 })
    }
    const { data: pub } = auth.adminClient.storage.from(PRODUCTS_BUCKET).getPublicUrl(path)
    sortBase += 1
    const { error: insErr } = await auth.adminClient.from('product_images').insert({
      product_id: productId,
      url: pub.publicUrl,
      is_primary: existing === 0 && i === 0,
      sort_order: sortBase,
    })
    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 })
    }
  }

  await syncPrimaryImageUrl(auth.adminClient, productId)

  const { data: list } = await auth.adminClient
    .from('product_images')
    .select('id, url, is_primary, sort_order')
    .eq('product_id', productId)
    .order('sort_order', { ascending: true })

  return NextResponse.json({ images: list || [] })
}

/** ?rowId=uuid — storage + satır silinir, products.image_url güncellenir */
export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id: productId } = await ctx.params
  const rowId = request.nextUrl.searchParams.get('rowId')
  if (!rowId) {
    return NextResponse.json({ error: 'rowId gerekli' }, { status: 400 })
  }

  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response

  const { data: row, error: selErr } = await auth.adminClient
    .from('product_images')
    .select('id, url')
    .eq('id', rowId)
    .eq('product_id', productId)
    .maybeSingle()

  if (selErr || !row) {
    return NextResponse.json({ error: 'Görsel kaydı yok' }, { status: 404 })
  }

  const path = storagePathFromPublicUrl(String((row as { url: string }).url))
  if (path) {
    await auth.adminClient.storage.from(PRODUCTS_BUCKET).remove([path])
  }

  const { error: delErr } = await auth.adminClient.from('product_images').delete().eq('id', rowId)
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 })
  }

  await syncPrimaryImageUrl(auth.adminClient, productId)

  const { data: list } = await auth.adminClient
    .from('product_images')
    .select('id, url, is_primary, sort_order')
    .eq('product_id', productId)
    .order('sort_order', { ascending: true })

  return NextResponse.json({ images: list || [] })
}
