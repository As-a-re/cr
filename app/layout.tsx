import type { Metadata, Viewport } from 'next'
import { CRMProvider } from '@/lib/crm-store'
import './globals.css'

export const metadata: Metadata = {
  title: 'Luxe CRM & Restaurant Operations Platform',
  description: 'AI-Powered Restaurant CRM, Floor Plan, POS, Kitchen KDS, and Predictive Analytics',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0f172a' },
    { media: '(prefers-color-scheme: dark)', color: '#090d16' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-slate-100 min-h-screen selection:bg-amber-500/30 selection:text-amber-200">
        <CRMProvider>{children}</CRMProvider>
      </body>
    </html>
  )
}
