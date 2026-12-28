import { NextResponse } from 'next/server'
import { getStatus } from '@/lib/warranty/api'
import { CrmApiError } from '@/lib/crm/api'
import { bajarImagenDelCrm } from '@/lib/crm/imagen'

/**
 * El logo del taller en la página pública de una garantía. Sin sesión: el token
 * ya es el secreto de esa página, y es lo único del pedido que llega al CRM.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const sinLogo = () => new NextResponse(null, { status: 404 })

  // En los logs no va el token ni el error entero, que puede traer la URL.
  try {
    const ruta = (await getStatus(token)).installer?.logoPath
    if (!ruta) return sinLogo()

    const res = await bajarImagenDelCrm({
      ruta,
      prefijo: '/api/public/workshop/logo/',
      mock: '/turnera-demo/logo.webp',
      cabeceras: { 'Cache-Control': 'private, max-age=60' },
    })
    if (res) return res
    console.error('[logo de garantía] el CRM no devolvió una imagen válida')
  } catch (err) {
    if (!(err instanceof CrmApiError && err.status === 404)) {
      console.error('[logo de garantía]', err instanceof CrmApiError ? err.status : (err as Error).name)
    }
  }
  return sinLogo()
}
