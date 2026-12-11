/**
 * Refresca la copia de respaldo del catálogo (data/catalogo.json) desde el CRM.
 *
 *   pnpm catalogo:sync
 *
 * El sitio NO lee este archivo en condiciones normales: lee el CRM en vivo
 * (`GET {CRM_BASE_URL}/api/public/catalog`, ver lib/catalogo-fuente.ts). Esta
 * copia es lo que se muestra si el CRM no responde, y lo que usa `CRM_MOCK=1`.
 * Corre antes de cada build (script `prebuild`) para que el respaldo no quede
 * viejo.
 *
 * Nunca corta el build: si el CRM no responde o responde mal, avisa y deja el
 * archivo como está. Si responde con el catálogo vacío SÍ lo regraba vacío: el
 * respaldo tiene que ser la última foto del CRM, no productos viejos que el CRM
 * ya despublicó.
 *
 * Hasta diciembre 2026 esto bajaba el catálogo de una planilla de Drive, que
 * era la fuente de verdad. Ahora la fuente es el CRM: un producto se edita en
 * su ficha, no acá ni en la planilla. NO editar data/catalogo.json a mano.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, 'data/catalogo.json')
const CRM = (process.env.CRM_BASE_URL || 'https://crm.kristallfilm.com').replace(/\/$/, '')

async function main() {
  if (process.env.CRM_MOCK === '1') {
    console.log('[catalogo] CRM_MOCK=1: dejo data/catalogo.json como está.')
    return
  }
  let body
  try {
    const res = await fetch(`${CRM}/api/public/catalog`, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    body = await res.json()
  } catch (err) {
    console.warn(`[catalogo] No pude leer el catálogo del CRM (${err instanceof Error ? err.message : err}).`)
    console.warn('[catalogo] Sigo con el data/catalogo.json commiteado.')
    return
  }

  if (!Array.isArray(body?.productos)) {
    console.warn('[catalogo] El CRM respondió sin lista de productos: no piso la copia de respaldo.')
    return
  }
  const productos = body.productos

  const salida = {
    _comentario:
      'Copia de respaldo del catálogo del CRM, generada por scripts/sync-catalogo.mjs. ' +
      'El sitio la usa solo si el CRM no responde. No editar a mano: el catálogo se edita en el CRM.',
    generadoEl: body.generadoEl ?? new Date().toISOString(),
    productos,
    // Líneas con logo subido en el CRM (slug + versión). Si el CRM no responde,
    // /api/catalogo/logo/<slug> cae al archivo fijo de public/.
    lineas: Array.isArray(body.lineas) ? body.lineas : [],
  }
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, JSON.stringify(salida, null, 2) + '\n', 'utf8')

  const lineas = new Set(productos.map((p) => p.linea)).size
  const conPrecio = productos.filter((p) => p.precio).length
  console.log(`[catalogo] ${productos.length} productos · ${lineas} líneas · ${conPrecio} con precio → data/catalogo.json`)
}

main()
