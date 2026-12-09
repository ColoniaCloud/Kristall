import fs from 'node:fs'
import path from 'node:path'
import { productoDestacadaSrc, lineaDestacadaSrc, type Producto, type Linea } from '@/lib/catalogo'
import { precioPublicado, precioPublicoDe } from '@/lib/precios'

const BASE = 'https://kristallfilm.com'
const LOCALES = ['es', 'en', 'de', 'pt'] as const

/**
 * Next.js no hace deep-merge de `openGraph`/`twitter` entre segmentos: si una
 * page define su propio `openGraph` sin `images`, pierde el default del layout
 * padre por completo (no solo el tamaño). Por eso cada generateMetadata que
 * define `openGraph` debe incluir explícitamente unas `images`, reusando esta
 * constante salvo que la página tenga una imagen propia (categoría, blog post).
 */
export const DEFAULT_OG_IMAGE = {
  url: '/og-default.jpg',
  width: 1200,
  height: 630,
  alt: 'Kristall Film — láminas de tecnología alemana',
}

export function buildAlternates(route: string, locale: string) {
  const languages: Record<string, string> = {
    'x-default': `${BASE}/es${route}`,
  }
  for (const loc of LOCALES) {
    languages[loc] = `${BASE}/${loc}${route}`
  }
  return {
    canonical: `${BASE}/${locale}${route}`,
    languages,
  }
}

/**
 * Foto de un producto para metadata/JSON-LD (generados en servidor, sin DOM,
 * así que no hay `onError` para caer a la foto de línea como hace
 * `ProductCard`/`ProductDetail` en el navegador). Se resuelve acá chequeando
 * el archivo en disco, una sola vez, al generar la página.
 */
export function resolveProductImage(p: Producto): string {
  const own = productoDestacadaSrc(p)
  const existsOnDisk = fs.existsSync(path.join(process.cwd(), 'public', own))
  return existsOnDisk ? own : lineaDestacadaSrc(p.lineaSlug)
}

/** URL canónica de la ficha de un producto. */
export function productUrl(p: Producto, locale: string): string {
  return `${BASE}/${locale}/productos/lineas/${p.lineaSlug}/${p.codigo.toLowerCase()}`
}

/**
 * Descripción en texto plano de un producto, para el JSON-LD y el feed de
 * Google/Meta: la de su línea (editorial, i18n) más los datos técnicos.
 */
export function productDescription(p: Producto, linea: Linea, lineaTexto: string): string {
  const specs = [
    p.tecnologia,
    p.vlt != null && `VLT ${p.vlt}%`,
    p.ir != null && `IR ${p.ir}%`,
    p.uvr != null && `UV ${p.uvr}%`,
    p.espesor && `${p.espesor.valor} ${p.espesor.unidad}`,
    p.garantiaAnios != null && `garantía ${p.garantiaAnios} años`,
  ].filter(Boolean)
  const base = lineaTexto || `Lámina ${linea.nombre} de Kristall Film.`
  return specs.length ? `${base} ${specs.join(' · ')}.` : base
}

/**
 * Nodo `Product` de schema.org para un producto, con URL propia a su ficha.
 *
 * Sigue lo que Google pide para «Fichas de productos» y listados de comercio
 * (name, image, offers con price/priceCurrency/availability, brand, sku/mpn) y
 * lo que Meta lee de los microdatos para su catálogo. No hay GTIN: Kristall es
 * marca propia, así que el identificador es marca + MPN (el código Kristall).
 *
 * Devuelve `null` si el producto no tiene precio publicado: Google marca como
 * inválido todo `Product` sin `offers`, `review` ni `aggregateRating`.
 *
 * Quedan afuera a propósito `shippingDetails` y `hasMerchantReturnPolicy`:
 * Google los recomienda, pero son condiciones comerciales que el negocio tiene
 * que definir; inventarlas sería publicar una promesa.
 */
export function productJsonLd(
  p: Producto,
  linea: Linea,
  locale: string,
  { nombre, descripcion, dolar }: { nombre: string; descripcion: string; dolar: number | null },
) {
  const precio = precioPublicoDe(p)
  if (!precio) return null
  const { monto, moneda } = precioPublicado(precio.usd, dolar)

  const url = productUrl(p, locale)
  const additionalProperty = [
    p.vlt != null && { '@type': 'PropertyValue', name: 'VLT', value: p.vlt, unitText: '%' },
    p.ir != null && { '@type': 'PropertyValue', name: 'IR Rejection', value: p.ir, unitText: '%' },
    p.uvr != null && { '@type': 'PropertyValue', name: 'UV Rejection', value: p.uvr, unitText: '%' },
    p.espesor && { '@type': 'PropertyValue', name: 'Thickness', value: p.espesor.valor, unitText: p.espesor.unidad },
    p.tecnologia && { '@type': 'PropertyValue', name: 'Technology', value: p.tecnologia },
    precio.medida && { '@type': 'PropertyValue', name: 'Roll size', value: precio.medida },
  ].filter(Boolean)

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: nombre,
    description: descripcion,
    sku: p.codigo,
    mpn: p.codigo,
    url,
    image: [`${BASE}${resolveProductImage(p)}`],
    brand: { '@type': 'Brand', name: 'Kristall Film' },
    category: googleProductCategory(p).ruta,
    ...(additionalProperty.length > 0 && { additionalProperty }),
    offers: {
      '@type': 'Offer',
      url,
      price: monto,
      priceCurrency: moneda,
      availability: p.disponible ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'Kristall Film', url: BASE },
      ...(p.garantiaAnios != null && {
        warranty: {
          '@type': 'WarrantyPromise',
          durationOfWarranty: { '@type': 'QuantitativeValue', value: p.garantiaAnios, unitCode: 'ANN' },
        },
      }),
    },
  }
}

/**
 * Etiquetas Open Graph de producto (`product:*`), las que lee el píxel y el
 * rastreador de Meta para armar o completar el catálogo desde la página. Se
 * renderizan como `<meta property>` en la page: React 19 las sube al <head>.
 */
export function productOpenGraphTags(p: Producto, dolar: number | null): Array<{ property: string; content: string }> {
  const precio = precioPublicoDe(p)
  const tags = [
    { property: 'product:brand', content: 'Kristall Film' },
    { property: 'product:retailer_item_id', content: p.codigo },
    { property: 'product:condition', content: 'new' },
    { property: 'product:availability', content: p.disponible ? 'in stock' : 'out of stock' },
    { property: 'product:category', content: googleProductCategory(p).id },
  ]
  if (precio) {
    const { monto, moneda } = precioPublicado(precio.usd, dolar)
    tags.push(
      { property: 'product:price:amount', content: monto },
      { property: 'product:price:currency', content: moneda },
    )
  }
  return tags
}

/**
 * Categoría de la Google Product Taxonomy (la usan el feed, Merchant Center y
 * Meta). IDs verificados contra taxonomy-with-ids.en-US.txt de Google:
 * - 2534 Vehicles & Parts > … > Motor Vehicle Window Parts & Accessories (láminas de auto)
 * - 913  Vehicles & Parts > … > Vehicle Maintenance, Care & Decor (PPF, protege la pintura)
 * - 5989 Home & Garden > Decor > Window Treatments > Window Films (arquitectura)
 */
const TAXONOMIA = {
  autos: { id: '2534', ruta: 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Window Parts & Accessories' },
  ppf: { id: '913', ruta: 'Vehicles & Parts > Vehicle Parts & Accessories > Vehicle Maintenance, Care & Decor' },
  arquitectura: { id: '5989', ruta: 'Home & Garden > Decor > Window Treatments > Window Films' },
}

export function googleProductCategory(p: Producto): { id: string; ruta: string } {
  if (p.nicho === 'arquitectura') return TAXONOMIA.arquitectura
  return p.lineaSlug === 'ppf' ? TAXONOMIA.ppf : TAXONOMIA.autos
}

/** Nodo `Organization` de schema.org para la marca Kristall Film (GEO / Knowledge Graph). */
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Kristall Film',
    url: BASE,
    logo: `${BASE}/logo.png`,
    sameAs: [
      'https://www.linkedin.com/company/135156381',
      'https://www.facebook.com/people/Kristall-Film-Latam/61590712143296/',
      'https://www.instagram.com/kristallfilm.la',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'hola@kristallfilm.com',
      contactType: 'customer service',
      availableLanguage: ['Spanish', 'English', 'German', 'Portuguese'],
    },
  }
}

/** Nodo `LocalBusiness` para showroom / distribución Kristall Film. */
export function localBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'Kristall Film Latam',
    image: `${BASE}/og-default.jpg`,
    telePhone: '+5491160484312',
    email: 'hola@kristallfilm.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Av. Juan B Justo 2918',
      addressLocality: 'Buenos Aires',
      addressRegion: 'CABA',
      addressCountry: 'AR',
    },
    url: BASE,
  }
}

/** Nodo `BreadcrumbList` de schema.org para navegación contextualizada en motores de búsqueda e IA. */
export function breadcrumbJsonLd(items: Array<{ name: string; item: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: it.item.startsWith('http') ? it.item : `${BASE}${it.item}`,
    })),
  }
}

/** Nodo `FAQPage` de schema.org para optimización AIO/GEO de consultas directas en navegadores de IA. */
export function faqJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export { BASE, LOCALES }

