/**
 * Alta del pedido del carrito como lead en el CRM
 * (`POST /api/public/web-orders`, con la key del sitio público).
 *
 * Nunca tira: el pedido no se frena porque el CRM esté caído, así que devuelve
 * `false` y deja el motivo en el log. Quien llama lo usa para avisarle al equipo
 * por mail que ese lead hay que cargarlo a mano.
 */

const CRM_TIMEOUT_MS = 10_000

export type PedidoWeb = {
  name: string
  email: string
  whatsapp: string
  address: string
  items: { nombre: string; codigo: string; quantity: number }[]
  wantsDistributorCall: boolean
}

export async function crearPedidoEnCrm(pedido: PedidoWeb, visitorIp: string): Promise<boolean> {
  // CRM_MOCK=1 es "desarrollar sin tocar el CRM real": acá no hay fixture que devolver.
  if (process.env.CRM_MOCK === '1') return false

  const baseUrl = process.env.CRM_BASE_URL
  const apiKey = process.env.CRM_PUBLIC_SITE_API_KEY
  if (!baseUrl || !apiKey) {
    console.error('[crm/web-orders] faltan CRM_BASE_URL o CRM_PUBLIC_SITE_API_KEY: el pedido no llega al CRM')
    return false
  }

  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/public/web-orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        // El CRM ve la IP de este servidor; esta cabecera lleva la del visitante
        // para que su tope por IP no se comparta entre todos.
        'x-portal-client-ip': visitorIp,
      },
      body: JSON.stringify(pedido),
      cache: 'no-store',
      signal: AbortSignal.timeout(CRM_TIMEOUT_MS),
    })
    if (!res.ok) {
      console.error('[crm/web-orders] el CRM rechazó el pedido', res.status, await res.text().catch(() => ''))
      return false
    }
    return true
  } catch (error) {
    console.error('[crm/web-orders] no se pudo llamar al CRM', error)
    return false
  }
}
