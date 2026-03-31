import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import {
  adminNewOrderEmailHtml,
  escapeHtml,
  formatAddressHtml,
  orderReceivedEmailHtml,
} from '@/lib/email-order'

type OrderRow = {
  id: string
  order_number: string
  user_id: string
  total: number
  shipping_address: Record<string, unknown> | null
  order_items: {
    product_name: string
    quantity: number
    price: number
    subtotal: number
  }[]
}

function supabaseFromBearer(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) return null
  return createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization')
  const token = authHeader?.replace(/^Bearer\s+/i, '')
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  }

  const supabase = supabaseFromBearer(token)
  if (!supabase) {
    return NextResponse.json({ error: 'Sunucu yapılandırması eksik' }, { status: 500 })
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser()
  if (userErr || !userData.user) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  }

  let body: { orderId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }

  const orderId = body.orderId
  if (!orderId || typeof orderId !== 'string') {
    return NextResponse.json({ error: 'orderId gerekli' }, { status: 400 })
  }

  const { data: order, error: oerr } = await supabase
    .from('orders')
    .select(
      `id, order_number, user_id, total, shipping_address,
       order_items (product_name, quantity, price, subtotal)`
    )
    .eq('id', orderId)
    .eq('user_id', userData.user.id)
    .maybeSingle()

  if (oerr || !order) {
    return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  }

  const o = order as OrderRow
  const items = Array.isArray(o.order_items) ? o.order_items : []
  const itemsHtml = items
    .map(
      (it) =>
        `<div style="margin-bottom:6px;">${escapeHtml(it.product_name)} × ${it.quantity} — ₺${Number(it.subtotal).toLocaleString('tr-TR')}</div>`
    )
    .join('')
  const itemsText = items
    .map((it) => `- ${it.product_name} × ${it.quantity} (${Number(it.subtotal).toLocaleString('tr-TR')} ₺)`)
    .join('\n')

  const totalStr = `₺${Number(o.total).toLocaleString('tr-TR')}`
  const addr = (o.shipping_address || {}) as Record<string, string | undefined | null>
  const addressHtml = formatAddressHtml(addr)

  const resendKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
  const adminEmail = process.env.ORDER_ADMIN_EMAIL
  const customerEmail = userData.user.email

  if (!resendKey) {
    return NextResponse.json({ ok: true, skipped: true, reason: 'RESEND_API_KEY yok' })
  }

  const resend = new Resend(resendKey)

  const customerHtml = orderReceivedEmailHtml({
    orderNumber: o.order_number,
    total: totalStr,
    itemsHtml,
    addressHtml,
  })

  let customerSend: { error?: unknown } | null = null
  if (customerEmail) {
    customerSend = await resend.emails.send({
      from,
      to: customerEmail,
      subject: `La Perla — Siparişiniz alındı (${o.order_number})`,
      html: customerHtml,
    })
  }

  let adminSend: { error?: unknown } | null = null
  if (adminEmail) {
    const adminBody = adminNewOrderEmailHtml({
      orderNumber: o.order_number,
      customerEmail: customerEmail || '—',
      customerName:
        (userData.user.user_metadata?.full_name as string) ||
        (userData.user.user_metadata?.name as string) ||
        '—',
      total: totalStr,
      itemsText,
    })
    adminSend = await resend.emails.send({
      from,
      to: adminEmail,
      subject: `[La Perla] Yeni sipariş ${o.order_number}`,
      text: adminBody,
    })
  }

  const waDigits = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '').replace(/\D/g, '')
  const waUrl =
    waDigits.length >= 10
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Yeni sipariş 🛍️\nNo: ${o.order_number}\nToplam: ${totalStr}\nMüşteri: ${customerEmail || '—'}\n${itemsText}`
        )}`
      : null

  return NextResponse.json({
    ok: true,
    customerEmailSent: !!customerEmail && !customerSend?.error,
    adminEmailSent: !!adminEmail && !adminSend?.error,
    adminWhatsAppUrl: waUrl,
  })
}
