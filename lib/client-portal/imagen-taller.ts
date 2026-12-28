import { NextResponse } from 'next/server'
import { bajarImagenDelCrm } from '@/lib/crm/imagen'
import { requireInstallerSession } from '@/lib/client-portal/workshop-bridge'
import { getWorkshopSettings, listWorkshopPhotos } from '@/lib/client-portal/workshop'
import type { ClientSession } from '@/lib/client-portal/session'

/**
 * Las imágenes del taller, servidas desde este mismo sitio: la CSP
 * (`img-src 'self'`) bloquea las que vengan del dominio del CRM.
 *
 * Nada del pedido del navegador llega al CRM: el taller sale de la cookie
 * firmada y la ruta de la imagen, de lo que el CRM devuelve para ese taller.
 */

interface Imagen {
  /** La ruta que devuelve el CRM para este taller, o `null` si no hay. */
  ruta: (session: ClientSession) => Promise<string | null>
  prefijo: string
  /** Los datos de ejemplo no tienen bytes: se redirige a una imagen de `public/`. */
  mock: string
  /** El CRM no tiene espejo /demo/ para todas. */
  enDemo: boolean
}

const ajuste =
  (campo: 'logoUrl' | 'heroUrl' | 'teamUrl') =>
  async ({ contactId }: ClientSession) =>
    (await getWorkshopSettings(contactId))[campo]

async function servir(imagen: Imagen) {
  const guard = await requireInstallerSession()
  if (!guard.ok) return guard.response
  const { session } = guard

  const sinFoto = () => new NextResponse(null, { status: 404 })
  if (session.demo && !imagen.enDemo) return sinFoto()

  try {
    const res = await bajarImagenDelCrm({
      ruta: await imagen.ruta(session),
      prefijo: imagen.prefijo,
      mock: imagen.mock,
      // La demo devuelve la ruta real, pero sus bytes están en el espejo /demo/.
      enCrm: session.demo ? (ruta) => ruta.replace('/api/public/', '/api/public/demo/') : undefined,
      cabeceras: {
        'Cache-Control': 'private, max-age=60',
        // Dos cuentas en el mismo navegador comparten la URL.
        Vary: 'Cookie',
      },
    })
    return res ?? sinFoto()
  } catch (err) {
    console.error('[imagen del taller]', err)
    return sinFoto()
  }
}

export const servirHero = () =>
  servir({
    ruta: ajuste('heroUrl'),
    prefijo: '/api/public/workshop/hero/',
    mock: '/turnera-demo/hero.webp',
    enDemo: true,
  })

export const servirLogo = () =>
  servir({
    ruta: ajuste('logoUrl'),
    prefijo: '/api/public/workshop/logo/',
    mock: '/turnera-demo/logo.webp',
    enDemo: true,
  })

export const servirTeam = () =>
  servir({
    ruta: ajuste('teamUrl'),
    prefijo: '/api/public/workshop/team/',
    mock: '/turnera-demo/team.webp',
    enDemo: false,
  })

/** `photoId` solo elige entre las fotos del álbum del taller de la sesión. */
export const servirFotoDelAlbum = (photoId: string) =>
  servir({
    ruta: async ({ contactId }) =>
      (await listWorkshopPhotos(contactId)).find((p) => p.id === photoId)?.url ?? null,
    prefijo: '/api/public/workshop/gallery/',
    mock: '/turnera-demo/team.webp',
    enDemo: true,
  })

/** La URL para un `<img>`, con versión: tras cambiar la foto no sirve la cacheada. */
export function urlImagenTaller(cual: 'logo' | 'hero' | 'team'): string {
  return `/api/portal/workshop/${cual}?v=${Date.now()}`
}
