/** 500 TL ve üzeri ücretsiz kargo (site duyurusu ile uyumlu) */
export const FREE_SHIPPING_THRESHOLD_TL = 500

export function shippingCostTl(subtotalAfterDiscount: number): number {
  if (subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD_TL) return 0
  return 49
}
