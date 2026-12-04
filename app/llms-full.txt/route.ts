import { buildLlmsFullTxt } from '@/lib/llms'
import { getCatalogo } from '@/lib/catalogo-fuente'

/**
 * /llms-full.txt — base de conocimiento técnica completa, con la tabla de
 * especificaciones producto por producto. Ver la nota de app/llms.txt/route.ts
 * sobre por qué es una ruta y no un archivo en `public/`.
 */
export const dynamic = 'force-static'
// Se regenera con el catálogo del CRM (lib/catalogo-fuente.ts).
export const revalidate = 300

export async function GET() {
  return new Response(buildLlmsFullTxt(await getCatalogo()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
