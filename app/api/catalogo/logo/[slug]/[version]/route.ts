import { lineaLogoFijoSrc } from '@/lib/catalogo'

/**
 * Logo de una línea subido en el CRM (ver lineaLogoSrc() en lib/catalogo.ts y
 * crm-polarizados/src/lib/web-line-logo.ts).
 *
 * Lo trae de `GET {CRM_BASE_URL}/api/public/catalog/lineas/<slug>/logo` y lo
 * sirve desde este dominio, así el navegador no le pega al CRM y la CSP no
 * tiene que abrirse. La versión de la URL cambia con cada subida, así que se
 * cachea para siempre (va en la ruta y no como `?v=`: Next 16 no acepta
 * imágenes locales con query string sin configurar `images.localPatterns`).
 *
 * Si el CRM no responde o no tiene logo, redirige al archivo fijo de `public/`
 * (que puede no existir para una línea nueva: la tarjeta queda sin logo, como
 * antes).
 */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const VERSION = /^[a-z0-9]{1,20}$/
const TIPOS = ['image/svg+xml', 'image/png']

function crmBaseUrl(): string {
  return (process.env.CRM_BASE_URL || 'https://crm.kristallfilm.com').replace(/\/$/, '')
}

function alArchivoFijo(slug: string): Response {
  // Location relativo: detrás del proxy, request.url no tiene el dominio público.
  return new Response(null, {
    status: 307,
    headers: { Location: lineaLogoFijoSrc(slug), 'Cache-Control': 'public, max-age=300' },
  })
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; version: string }> }) {
  const { slug, version } = await params
  if (!SLUG.test(slug) || !VERSION.test(version)) return new Response('Not found', { status: 404 })

  if (process.env.CRM_MOCK === '1') return alArchivoFijo(slug)

  try {
    const res = await fetch(`${crmBaseUrl()}/api/public/catalog/lineas/${slug}/logo?v=${version}`, {
      next: { revalidate: 86_400, tags: ['catalogo'] },
      signal: AbortSignal.timeout(5000),
    })
    const tipo = (res.headers.get('content-type') ?? '').split(';')[0].trim()
    if (!res.ok || !TIPOS.includes(tipo)) return alArchivoFijo(slug)

    return new Response(await res.arrayBuffer(), {
      headers: {
        'Content-Type': tipo,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        // Aunque alguien abra el SVG directo, no ejecuta nada.
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    })
  } catch (err) {
    console.warn(`[catalogo] No pude traer el logo de «${slug}» del CRM (${err instanceof Error ? err.message : err}).`)
    return alArchivoFijo(slug)
  }
}
