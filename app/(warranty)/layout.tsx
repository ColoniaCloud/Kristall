import type { Metadata } from 'next'
import { Toaster } from '@/components/ui/sonner'
import { fontsClassName } from '@/lib/fonts'
import { CatalogoProvider } from '@/components/catalogo/CatalogoProvider'
import { getCatalogo, serializarCatalogo } from '@/lib/catalogo-fuente'
import '../globals.css'

export const metadata: Metadata = {
  title: { default: 'Garantía | Kristall Film', template: '%s | Garantía Kristall' },
  robots: { index: false, follow: false },
}

export default async function WarrantyLayout({ children }: { children: React.ReactNode }) {
  // Los logos de línea de la garantía salen del catálogo (LineLogosStrip).
  const catalogo = serializarCatalogo(await getCatalogo())
  return (
    <html lang="es" className={fontsClassName}>
      <body className="kf-app-theme min-h-screen bg-background text-foreground antialiased">
        <CatalogoProvider catalogo={catalogo}>{children}</CatalogoProvider>
        <Toaster position="top-right" />
      </body>
    </html>
  )
}
