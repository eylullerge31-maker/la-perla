import type { Metadata } from 'next'
import './globals.css'
import Providers from '@/components/Providers'

export const metadata: Metadata = {
  title: 'La Perla — Eşarp & Aksesuar',
  description: 'İpek eşarplar, tasarım çantalar ve özel aksesuarlar',
  keywords: ['eşarp', 'ipek eşarp', 'çanta', 'aksesuar', 'La Perla'],
  icons: {
    icon: [{ url: '/logo.png', type: 'image/png' }],
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'La Perla — Eşarp & Aksesuar',
    description: 'İpek eşarplar, tasarım çantalar ve özel aksesuarlar',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="tr">
      <head>
        <link rel="icon" href="/logo.png" type="image/png" />
        <link rel="shortcut icon" href="/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
