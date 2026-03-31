export const CARGO_TRACKING_BASE: Record<string, string> = {
  Yurtiçi: 'https://www.yurticikargo.com/tr/online-islemler/gonderi-sorgula?code=',
  Aras: 'https://www.araskargo.com.tr/musterihizmetleri/kargotakip.aspx?code=',
  MNG: 'https://www.mngkargo.com.tr/gonderi-sorgulama?code=',
  PTT: 'https://www.ptt.gov.tr/tr/anasayfa/kargotakip?code=',
  Sürat: 'https://www.suratkargo.com.tr/KargoTakip?code=',
}

export const CARGO_COMPANY_OPTIONS = ['Yurtiçi', 'Aras', 'MNG', 'PTT', 'Sürat'] as const

export function cargoTrackingUrl(company: string | null, trackingNumber: string | null): string | null {
  if (!company || !trackingNumber?.trim()) return null
  const base = CARGO_TRACKING_BASE[company]
  if (!base) return null
  return `${base}${encodeURIComponent(trackingNumber.trim())}`
}
