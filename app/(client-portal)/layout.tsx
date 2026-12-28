import type { Metadata } from 'next'
import { fontsClassName } from '@/lib/fonts'
import '../globals.css'

export const metadata: Metadata = {
  title: { default: 'Panel de Cliente | Kristall Film', template: '%s | Panel Kristall' },
  robots: { index: false, follow: false },
  manifest: '/manifest-cliente.json',
  icons: {
    icon: [{ url: '/icon-cliente-192.png', sizes: '192x192', type: 'image/png' }],
    apple: '/apple-touch-icon-cliente.png',
  },
  appleWebApp: {
    capable: true,
    // 'default' y no translúcida: el panel es claro y el reloj del iPhone
    // quedaría blanco sobre blanco.
    statusBarStyle: 'default',
    title: 'Kristall Cliente',
  },
}

export default function ClientPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={fontsClassName}>
      <body className="kf-app-theme min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  )
}
