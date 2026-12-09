import { NextResponse } from 'next/server'
import { getCatalogo } from '@/lib/catalogo-fuente'

/**
 * El catálogo publicado, en JSON: el mismo que muestra /productos, que sale del
 * CRM (lib/catalogo-fuente.ts). Público a propósito: códigos, líneas, datos
 * técnicos y precio al público, nada que no esté en las fichas.
 *
 * `/api/*` está fuera del matcher de middleware.ts, y esta ruta es más
 * específica que `[...slug]`, así que gana sobre el catch-all de Payload.
 */
export const dynamic = 'force-static'
export const revalidate = 300

export async function GET() {
  const { generadoEl, fuente, dolar, productos } = await getCatalogo()
  return NextResponse.json({ generadoEl, fuente, dolar, productos })
}
