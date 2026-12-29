import type { Metadata } from 'next'
import { buildAlternates, DEFAULT_OG_IMAGE } from '@/lib/seo'
import ProductsHero from '@/components/product/ProductsHero'
import DatasheetDownloadBar from '@/components/product/DatasheetDownloadBar'
import ProductsClient from '@/components/product/ProductsClient'
import { setRequestLocale } from 'next-intl/server'

const pageMeta: Record<string, { title: string; description: string }> = {
  es: { title: 'Productos', description: 'Explorá nuestro catálogo completo de láminas automotrices, arquitectónicas y PPF.' },
  en: { title: 'Products', description: 'Browse our full catalog of automotive, architectural and PPF window films.' },
  de: { title: 'Produkte', description: 'Durchstöbern Sie unser vollständiges Sortiment an Automobil-, Architektur- und Lackschutzfolien.' },
  pt: { title: 'Produtos', description: 'Explore nosso catálogo completo de películas automotivas, arquitetônicas e PPF.' },
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const m = pageMeta[locale] ?? pageMeta.es
  return {
    title: m.title,
    description: m.description,
    alternates: buildAlternates('/productos', locale),
    openGraph: { title: `${m.title} | Kristall Film`, description: m.description, url: `https://kristallfilm.com/${locale}/productos`, images: [DEFAULT_OG_IMAGE] },
  }
}

export default async function ProductsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  return (
    <div className="min-h-screen bg-[#F2F2F0]">
      <ProductsHero />
      <DatasheetDownloadBar />
      <ProductsClient />
    </div>
  )
}
