import { cache } from 'react'
import respaldoJson from '@/data/catalogo.json'
import { construirCatalogo, normalizarLogos, normalizarProductos, type Catalogo, type LogosDeLineas, type Producto } from '@/lib/catalogo'
import { getCotizacionOficial } from '@/lib/cotizacion'

/**
 * De dónde sale el catálogo: el CRM, en vivo.
 *
 * `GET {CRM_BASE_URL}/api/public/catalog` devuelve los productos de marca Kristall
 * que tienen prendido «Publicar en la web», con su ficha y su precio final en dólares (ver
 * crm-polarizados/src/lib/web-catalog.ts). Es público y sin API key: es lo mismo
 * que muestra /productos.
 *
 * Se cachea `REVALIDAR_SEGUNDOS` en el Data Cache de Next, así que un cambio en
 * el CRM se ve en la web a los pocos minutos sin deploy, y las páginas que lo
 * usan pasan a ser ISR con ese mismo intervalo.
 *
 * El CRM es la ÚNICA fuente: lo que el CRM no publica (producto desactivado, sin el
 * interruptor «Publicar», borrado) no aparece, y eso incluye el caso de que no
 * quede ninguno. Un catálogo vacío es una respuesta válida y no activa el respaldo.
 *
 * La copia `data/catalogo.json` solo se usa si el CRM NO responde (caída, timeout,
 * error). Es la última foto del propio CRM (la regraba `scripts/sync-catalogo.mjs`
 * en cada build, también cuando está vacía), nunca datos escritos a mano.
 *
 * Con `CRM_MOCK=1` (desarrollo sin CRM) se usa directamente el respaldo.
 */
export const REVALIDAR_SEGUNDOS = 300

function crmBaseUrl(): string {
  return (process.env.CRM_BASE_URL || 'https://crm.kristallfilm.com').replace(/\/$/, '')
}

/**
 * Pesos por dólar. Manda la cotización del CRM, que es con la que se registran
 * las ventas; si no vino, se le pregunta a la misma fuente que usa el CRM.
 */
async function dolarDe(cotizacion: unknown): Promise<number | null> {
  const venta = (cotizacion as { venta?: unknown } | null | undefined)?.venta
  if (typeof venta === 'number' && Number.isFinite(venta) && venta > 0) return venta
  return (await getCotizacionOficial())?.venta ?? null
}

async function respaldo(): Promise<Catalogo> {
  const json = respaldoJson as { generadoEl?: string; productos?: unknown; lineas?: unknown }
  return construirCatalogo(normalizarProductos(json.productos), {
    generadoEl: json.generadoEl ?? null,
    fuente: 'respaldo',
    dolar: await dolarDe(null),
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
    const body = (await res.json()) as {
      generadoEl?: string
      cotizacion?: unknown
      productos?: unknown
      lineas?: unknown
    }
    if (!Array.isArray(body.productos)) {
      console.warn('[catalogo] El CRM respondió sin lista de productos; uso la copia de respaldo.')
      return null
    }
    const productos = normalizarProductos(body.productos)
    return construirCatalogo(productos, {
      generadoEl: body.generadoEl ?? null,
      fuente: 'crm',
      dolar: await dolarDe(body.cotizacion),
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
  dolar: number | null
  productos: Producto[]
  logos: LogosDeLineas
}

export function serializarCatalogo(c: Catalogo): CatalogoSerializado {
  const logos: LogosDeLineas = {}
  for (const l of c.lineas) if (l.logoVersion) logos[l.slug] = l.logoVersion
  return { generadoEl: c.generadoEl, fuente: c.fuente, dolar: c.dolar, productos: c.productos, logos }
}
