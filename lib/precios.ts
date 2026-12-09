import type { Precio, Producto } from '@/lib/catalogo'

export type { Precio }

/**
 * Precio al público por producto, publicado en la ficha, en el JSON-LD y en el
 * feed de productos.
 *
 * Sale del CRM (ver lib/catalogo-fuente.ts) en dólares y con IVA: el «precio de
 * venta» de la ficha, o el de lista + IVA. Con una promoción vigente, `usd` es el
 * promocional y `usdAntes` el de venta. El CRM hace esa cuenta; acá solo se lee y
 * se pasa a pesos. Hasta diciembre 2026 había una tabla a mano.
 *
 * Google exige `offers` (o reseñas) en todo `Product`: un producto sin precio no
 * emite `Product` en el JSON-LD y la ficha invita a consultarlo — ver
 * `productJsonLd()` en lib/seo.ts.
 */

/**
 * Interruptor general de los precios públicos. En `false` ninguna ficha muestra
 * precio ni lo publica en el JSON-LD ni en el feed, y la ficha invita a
 * consultarlo. Apagado del 2026-10-17 al 2026-12-04 por un error en la lista
 * vieja; se prendió al pasar los precios al CRM.
 */
export const PRECIOS_PUBLICADOS = true

/** Precio cargado en el CRM, se publique o no. */
export function precioDe(p: Producto): Precio | null {
  return p.precio
}

/** Precio que se muestra al público: null mientras los precios no estén publicados. */
export function precioPublicoDe(p: Producto): Precio | null {
  return PRECIOS_PUBLICADOS ? precioDe(p) : null
}

/**
 * Redondea a miles de pesos: si lo que sobra pasa de 400 sube, si no baja
 * (200.600 → 201.000, 200.350 → 200.000). Un monto que quedaría en cero se deja.
 */
export function redondearArs(n: number): number {
  const pesos = Math.round(n)
  const sobra = pesos % 1000
  const redondo = pesos - sobra + (sobra > 400 ? 1000 : 0)
  return redondo > 0 ? redondo : pesos
}

/** Precio en pesos que se muestra y se publica: al dólar del día, redondeado. */
export function usdEnArs(usd: number, dolar: number): number {
  return redondearArs(usd * dolar)
}

// Formato a mano y no con Intl: el ICU del servidor y el del navegador pueden
// diferir en el espacio después del signo, y eso rompe la hidratación.
const conMiles = (entero: string) => entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** "$140.000" — formato argentino en todos los idiomas. */
export function formatearArs(n: number): string {
  return `$${conMiles(String(Math.round(n)))}`
}

/** "USD 189,08" — sin decimales cuando es un número redondo. */
export function formatearUsd(n: number): string {
  const [entero, decimales] = n.toFixed(2).split('.')
  return `USD ${conMiles(entero)}${decimales === '00' ? '' : `,${decimales}`}`
}

/**
 * El precio tal como se publica a Google y Meta: en pesos (la moneda del país al
 * que se le vende), o en dólares si no hay cotización.
 */
export function precioPublicado(usd: number, dolar: number | null): { monto: string; moneda: 'ARS' | 'USD' } {
  return dolar
    ? { monto: usdEnArs(usd, dolar).toFixed(2), moneda: 'ARS' }
    : { monto: usd.toFixed(2), moneda: 'USD' }
}
