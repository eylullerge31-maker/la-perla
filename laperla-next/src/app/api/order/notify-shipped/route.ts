import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { cargoTrackingUrl } from '@/lib/cargo'
import { orderShippedEmailHtml } from '@/lib/email-order'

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

  // Admin kontrolünü metadata alanlarına değil DB fonksiyonuna bağla.
  try {
    const { data: isAdmin, error: aErr } = await supabase.rpc('laperla_is_admin')
    if (aErr || isAdmin !== true) {
      return NextResponse.json({ error: 'Yetkisiz' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 403 })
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
    .select('order_number, cargo_company, tracking_number, customer_email')
    .eq('id', orderId)
    .maybeSingle()

  if (oerr || !order) {
    return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 })
  }

  const row = order as {
    order_number: string
    cargo_company: string | null
    tracking_number: string | null
    customer_email: string | null
  }

  if (!row.cargo_company || !row.tracking_number?.trim()) {
    return NextResponse.json({ error: 'Kargo bilgisi eksik' }, { status: 400 })
  }

  const customerEmail = row.customer_email?.trim()
  if (!customerEmail) {
    return NextResponse.json({ ok: true, skipped: true, reason: 'Siparişte müşteri e-postası yok' })
  }

  const resendKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'

  if (!resendKey) {
    return NextResponse.json({ ok: true, skipped: true, reason: 'RESEND_API_KEY yok' })
  }

  const trackUrl = cargoTrackingUrl(row.cargo_company, row.tracking_number)
  const html = orderShippedEmailHtml({
    orderNumber: row.order_number,
    company: row.cargo_company,
    trackingNumber: row.tracking_number,
    trackingUrl: trackUrl,
  })

  const resend = new Resend(resendKey)
  const sent = await resend.emails.send({
    from,
    to: customerEmail,
    subject: `La Perla — Kargonuz yola çıktı (${row.order_number})`,
    html,
  })

  if (sent.error) {
    return NextResponse.json({ error: String(sent.error) }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
