import { NextResponse } from 'next/server'

/**
 * Baja una imagen del CRM para servirla desde este sitio: la CSP
 * (`img-src 'self'`) bloquea las que vengan de su dominio.
 *
 * SVG queda afuera a propósito: servido desde este origen puede ejecutar código.
 */

const TIPOS = ['image/png', 'image/jpeg', 'image/webp']

export async function bajarImagenDelCrm({
  ruta,
  prefijo,
  mock,
  enCrm = (r) => r,
  cabeceras,
}: {
  /** La ruta que devolvió el CRM, nunca una que venga del navegador. */
  ruta: string | null
  prefijo: string
  /** Los datos de ejemplo no tienen bytes: se redirige a una imagen de `public/`. */
  mock: string
  enCrm?: (ruta: string) => string
  cabeceras: Record<string, string>
}): Promise<NextResponse | null> {
  // `%2e%2e` también sube de directorio al resolver la URL.
  if (!ruta?.startsWith(prefijo) || /(\.|%2e){2}/i.test(ruta)) return null

  if (process.env.CRM_MOCK === '1') {
    return new NextResponse(null, { status: 307, headers: { Location: mock } })
  }

  const baseUrl = process.env.CRM_BASE_URL
  if (!baseUrl) return null

  const res = await fetch(`${baseUrl.replace(/\/$/, '')}${enCrm(ruta)}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })
  const tipo = res.headers.get('content-type')?.split(';')[0].trim() ?? ''
  if (!res.ok || !TIPOS.includes(tipo)) return null

  return new NextResponse(await res.arrayBuffer(), {
    headers: { ...cabeceras, 'Content-Type': tipo, 'X-Content-Type-Options': 'nosniff' },
  })
}
