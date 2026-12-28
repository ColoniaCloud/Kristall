/**
 * El link con el que el cliente final activa su garantía. Una sola función para
 * el mail y para la pantalla, así no pueden diferir.
 */
export function linkDeGarantia(activationToken: string): string {
  const sitio = process.env.NEXT_PUBLIC_SITE_URL || 'https://kristallfilm.com'
  // encodeURIComponent: el token no puede escaparse del path.
  return `${sitio}/garantia/${encodeURIComponent(activationToken)}`
}
