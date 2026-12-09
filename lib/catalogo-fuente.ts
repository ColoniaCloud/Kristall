import { cache } from 'react'
import respaldoJson from '@/data/catalogo.json'
import { construirCatalogo, normalizarLogos, normalizarProductos, type Catalogo, type LogosDeLineas, type Producto } from '@/lib/catalogo'

/**
 * De dónde sale el catálogo: el CRM, en vivo.
 *
 * `GET {CRM_BASE_URL}/api/public/catalog` devuelve los productos de marca Kristall
 * que tienen prendido «Publicar en la web», con su ficha y su precio final (ver
 * crm-polarizados/src/lib/web-catalog.ts). Es público y sin API key: es lo mismo
 * que muestra /productos.
 *
 * Se cachea `REVALIDAR_SEGUNDOS` en el Data Cache de Next, así que un cambio en
 * el CRM se ve en la web a los pocos minutos sin deploy, y las páginas que lo
 * usan pasan a ser ISR con ese mismo intervalo.
 *
 * Si el CRM no responde, responde mal o devuelve un catálogo vacío, se usa la
 * copia de respaldo `data/catalogo.json` (la refresca `scripts/sync-catalogo.mjs`
 * en cada build). Un catálogo vacío se trata como error a propósito: que nadie
 * haya prendido el interruptor no puede dejar el sitio sin productos.
 *
 * Con `CRM_MOCK=1` (desarrollo sin CRM) se usa directamente el respaldo.
 */
export const REVALIDAR_SEGUNDOS = 300

function crmBaseUrl(): string {
  return (process.env.CRM_BASE_URL || 'https://crm.kristallfilm.com').replace(/\/$/, '')
}

function respaldo(): Catalogo {
  const json = respaldoJson as { generadoEl?: string; productos?: unknown; lineas?: unknown }
  return construirCatalogo(normalizarProductos(json.productos), {
    generadoEl: json.generadoEl ?? null,
    fuente: 'respaldo',
    logos: normalizarLogos(json.lineas),
  })
}

async function delCrm(): Promise<Catalogo | null> {
  try {
    const res = await fetch(`${crmBaseUrl()}/api/public/catalog`, {
      next: { revalidate: REVALIDAR_SEGUNDOS, tags: ['catalogo'] },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      console.warn(`[catalogo] El CRM respondió ${res.status}; uso la copia de respaldo.`)
      return null
    }
    const body = (await res.json()) as { generadoEl?: string; productos?: unknown; lineas?: unknown }
    const productos = normalizarProductos(body.productos)
    if (productos.length === 0) {
      console.warn('[catalogo] El CRM devolvió el catálogo vacío; uso la copia de respaldo.')
      return null
    }
    return construirCatalogo(productos, {
      generadoEl: body.generadoEl ?? null,
      fuente: 'crm',
      logos: normalizarLogos(body.lineas),
    })
  } catch (err) {
    console.warn(`[catalogo] No pude leer el CRM (${err instanceof Error ? err.message : err}); uso la copia de respaldo.`)
    return null
  }
}

/** El catálogo vigente. Una sola lectura por request (React `cache`). */
export const getCatalogo = cache(async (): Promise<Catalogo> => {
  if (process.env.CRM_MOCK === '1') return respaldo()
  return (await delCrm()) ?? respaldo()
})

/** Lo que se le pasa al navegador: la lista plana, el resto se arma allá. */
export interface CatalogoSerializado {
  generadoEl: string | null
  fuente: Catalogo['fuente']
  productos: Producto[]
  logos: LogosDeLineas
}

export function serializarCatalogo(c: Catalogo): CatalogoSerializado {
  const logos: LogosDeLineas = {}
  for (const l of c.lineas) if (l.logoVersion) logos[l.slug] = l.logoVersion
  return { generadoEl: c.generadoEl, fuente: c.fuente, productos: c.productos, logos }
}
