import type { Precio, Producto } from '@/lib/catalogo'

export type { Precio }

/**
 * Precio al público por producto, publicado en la ficha, en el JSON-LD y en el
 * feed de productos.
 *
 * Sale del CRM (ver lib/catalogo-fuente.ts): el «precio web» de la ficha, que es
 * final con IVA, o si está vacío el precio de venta del CRM más el 21 %. El CRM
 * hace la cuenta; acá solo se lee. Hasta diciembre 2026 había una tabla a mano.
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

/** "$ 140.000" — siempre en formato argentino, la moneda es ARS en todos los idiomas. */
export function formatearArs(n: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)
}
