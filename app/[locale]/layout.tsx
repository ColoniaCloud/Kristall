import { NextIntlClientProvider } from 'next-intl'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import WhatsAppFloatingButton from '@/components/layout/WhatsAppFloatingButton'
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics'
import MetaPixel from '@/components/analytics/MetaPixel'
import type { Metadata } from 'next'
import { fontsClassName } from '@/lib/fonts'
import '../globals.css'
import { CatalogoProvider } from '@/components/catalogo/CatalogoProvider'
import { getCatalogo, serializarCatalogo } from '@/lib/catalogo-fuente'

const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Kristall Film',
  url: 'https://kristallfilm.com',
  logo: {
    '@type': 'ImageObject',
    url: 'https://kristallfilm.com/LogoPlano.png',
    width: 300,
    height: 80,
  },
  description: 'Distribuidor oficial de láminas polarizantes de tecnología alemana para automotriz, arquitectura y PPF en Latinoamérica.',
  areaServed: { '@type': 'Country', name: 'Argentina' },
  knowsLanguage: ['es', 'en', 'de', 'pt'],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    availableLanguage: ['Spanish', 'English', 'German', 'Portuguese'],
  },
}

const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Kristall Film',
  url: 'https://kristallfilm.com',
  inLanguage: ['es', 'en', 'de', 'pt'],
}

const localeMeta: Record<string, { title: string; description: string; locale: string }> = {
  es: {
    title: 'Kristall Film',
    description: 'Láminas polarizantes de tecnología alemana para automotriz, arquitectura y PPF. Distribuidor oficial en Argentina.',
    locale: 'es_AR',
  },
  en: {
    title: 'Kristall Film',
    description: 'German-engineered window films for automotive, architectural and PPF applications. Official distributor in Argentina.',
    locale: 'en_US',
  },
  de: {
    title: 'Kristall Film',
    description: 'Deutsche Folientechnologie für Automobil, Architektur und Lackschutzfolie. Offizieller Vertrieb in Argentinien.',
    locale: 'de_DE',
  },
  pt: {
    title: 'Kristall Film',
    description: 'Películas de insulfilm de tecnologia alemã para automotivo, arquitetura e PPF. Distribuidor oficial na América Latina.',
    locale: 'pt_BR',
  },
}

/**
 * Sin esto el segmento [locale] no tiene params conocidos en build y NINGUNA
 * ruta del sitio público se prerenderiza (ver AUDITORIA-SEO-GEO-AIO.md, P1-1).
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const meta = localeMeta[locale] ?? localeMeta.es
  return {
    // Objeto {default, template} en vez de un string plano: un string acá
    // "resetea" la cadena de template heredada del layout raíz para TODAS
    // las páginas hijas (nosotros, blog, productos, ...), que terminan sin
    // el sufijo " | Kristall Film" en su <title>. Ver auditoría SEO.
    title: { default: meta.title, template: '%s | Kristall Film' },
    description: meta.description,
    alternates: {
      canonical: `https://kristallfilm.com/${locale}`,
      languages: {
        'x-default': 'https://kristallfilm.com/es',
        es: 'https://kristallfilm.com/es',
        en: 'https://kristallfilm.com/en',
        de: 'https://kristallfilm.com/de',
        pt: 'https://kristallfilm.com/pt',
      },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `/${locale}`,
      locale: meta.locale,
      alternateLocale: Object.values(localeMeta)
        .filter(m => m.locale !== meta.locale)
        .map(m => m.locale),
      // Next.js no hace deep-merge de `openGraph` entre segmentos: si este layout
      // define `openGraph` sin `images`, se pierde el default del layout raíz
      // (app/layout.tsx) para TODA página bajo [locale] que no declare el suyo propio.
      images: [{ url: '/og-default.jpg', width: 1200, height: 630, alt: 'Kristall Film — láminas de tecnología alemana' }],
    },
  }
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) notFound()
  // Habilita el renderizado estático: sin esta llamada getMessages/getTranslations
  // leen la request y vuelven dinámica toda página del árbol. Cada page.tsx bajo
  // [locale] tiene que llamarla también.
  setRequestLocale(locale)
  const messages = await getMessages()
  const catalogo = serializarCatalogo(await getCatalogo())
  return (
    <html lang={locale} className={fontsClassName}>
      <body className="flex min-h-screen flex-col">
        <NextIntlClientProvider messages={messages}>
          <CatalogoProvider catalogo={catalogo}>
          <Header />
          {/* relative+z-10+bg opaco: <main> se desliza por encima del footer y lo
              "descubre" al llegar al final (efecto cortina / parallax). */}
          <main className="relative z-10 flex-1 bg-[var(--bg)]">{children}</main>
          <Footer />
          <WhatsAppFloatingButton />
          </CatalogoProvider>
        </NextIntlClientProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }}
        />
        <GoogleAnalytics />
        <MetaPixel />
      </body>
    </html>
  )
}
