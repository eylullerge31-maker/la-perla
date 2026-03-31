export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

type Addr = Record<string, string | undefined | null>

export function formatAddressHtml(a: Addr | null): string {
  if (!a) return '—'
  const parts = [a.full_name, a.phone, a.full_address, a.neighborhood, a.district, a.city, a.postal_code].filter(Boolean)
  return escapeHtml(parts.join(', ') || '—')
}

export function orderReceivedEmailHtml(params: {
  orderNumber: string
  total: string
  itemsHtml: string
  addressHtml: string
}): string {
  const bg = '#FDF5F5'
  const brown = '#7A3A3A'
  const rose = '#C47878'
  return `<!DOCTYPE html><html><body style="margin:0;background:${bg};font-family:Georgia,serif;color:${brown};padding:24px;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(196,124,124,.12);">
    <tr><td style="padding:28px 24px;background:linear-gradient(135deg,#E09C9B,#F5E0E0);text-align:center;">
      <div style="font-size:22px;letter-spacing:4px;color:${brown};">LA PERLA</div>
      <div style="font-size:10px;letter-spacing:3px;color:#C9A84C;text-transform:uppercase;margin-top:6px;">Eşarp &amp; Aksesuar</div>
    </td></tr>
    <tr><td style="padding:24px;">
      <p style="margin:0 0 12px;font-size:15px;">Siparişiniz alındı. Teşekkür ederiz.</p>
      <p style="margin:0 0 8px;font-size:13px;"><strong>Sipariş no:</strong> ${escapeHtml(params.orderNumber)}</p>
      <p style="margin:0 0 20px;font-size:13px;"><strong>Toplam:</strong> ${escapeHtml(params.total)}</p>
      <h3 style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${rose};margin:0 0 10px;">Ürünler</h3>
      <div style="font-size:13px;line-height:1.6;">${params.itemsHtml}</div>
      <h3 style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${rose};margin:20px 0 10px;">Teslimat</h3>
      <p style="font-size:13px;line-height:1.6;margin:0;">${params.addressHtml}</p>
    </td></tr>
  </table>
</body></html>`
}

export function adminNewOrderEmailHtml(params: {
  orderNumber: string
  customerEmail: string
  customerName: string
  total: string
  itemsText: string
}): string {
  return `Yeni sipariş — La Perla

Sipariş: ${params.orderNumber}
Müşteri: ${params.customerName} <${params.customerEmail}>
Toplam: ${params.total}

Ürünler:
${params.itemsText}
`
}

export function orderShippedEmailHtml(params: {
  orderNumber: string
  company: string
  trackingNumber: string
  trackingUrl: string | null
}): string {
  const href = params.trackingUrl?.replace(/"/g, '') ?? ''
  const link = href ? `<p><a href="${href}">Kargo takibi</a></p>` : ''
  return `<!DOCTYPE html><html><body style="font-family:sans-serif;color:#7A3A3A;padding:20px;">
  <h2 style="color:#C47878;">Kargonuz yola çıktı</h2>
  <p>Sipariş <strong>${escapeHtml(params.orderNumber)}</strong></p>
  <p>Firma: <strong>${escapeHtml(params.company)}</strong></p>
  <p>Takip no: <strong>${escapeHtml(params.trackingNumber)}</strong></p>
  ${link}
  <p style="margin-top:24px;font-size:13px;color:#A85A5A;">La Perla Eşarp &amp; Aksesuar</p>
</body></html>`
}
