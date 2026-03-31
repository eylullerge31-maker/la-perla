import { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/site-url'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl()
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 1 },
    { url: `${base}/urunler`, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 0.9 },
    { url: `${base}/sepet`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.5 },
    { url: `${base}/magaza`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${base}/giris`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${base}/kayit`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.4 },
  ]
}
