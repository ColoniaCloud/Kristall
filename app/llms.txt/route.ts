import { buildLlmsTxt } from '@/lib/llms'
import { getCatalogo } from '@/lib/catalogo-fuente'

/**
 * /llms.txt — índice del sitio para motores de IA (convención llmstxt.org).
 *
 * Route handler y no un archivo en `public/` porque el contenido se genera desde
 * `lib/catalogo.ts`: un estático no puede leer el catálogo y era exactamente por
 * eso que la versión anterior había divergido del catálogo. `force-static` lo
 * prerenderiza y `revalidate` lo regenera con el catálogo del CRM.
 *
 * Ojo: si alguien vuelve a crear `public/llms.txt`, ese archivo gana sobre esta
 * ruta y el contenido generado deja de servirse sin aviso.
 */
export const dynamic = 'force-static'
// Se regenera con el catálogo del CRM (lib/catalogo-fuente.ts).
export const revalidate = 300

export async function GET() {
  return new Response(buildLlmsTxt(await getCatalogo()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
