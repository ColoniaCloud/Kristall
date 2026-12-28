import { cache } from 'react'
import { listBookings } from '@/lib/client-portal/workshop'

/**
 * Pedidos de turno sin responder, para los globitos del menú y del Inicio.
 *
 * Con `cache()` el layout y la página comparten la misma llamada al CRM dentro
 * de una carga. Traga cualquier error: un número de adorno no puede romper el
 * panel, y las páginas ya manejan el 401 y el 403.
 */
export const contarPedidos = cache(async (contactId: string) => {
  try {
    return (await listBookings(contactId, true)).length
  } catch {
    return 0
  }
})
