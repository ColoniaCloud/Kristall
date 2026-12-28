import { limiteDeInstalaciones } from '@/lib/client-portal/product-category'
import type { WorkshopStockRoll } from '@/lib/client-portal/workshop'

export type Disponibilidad = { puede: true } | { puede: false; motivo: string }

/**
 * Si de un rollo se puede generar otra garantía, y si no, por qué. El CRM lo
 * vuelve a controlar: esto es para no ofrecer algo que va a rebotar.
 */
export function disponibilidadRollo(
  roll: Pick<WorkshopStockRoll, 'status' | 'installations' | 'product' | 'totalM2' | 'availableM2'>
): Disponibilidad {
  const no = (motivo: string): Disponibilidad => ({ puede: false, motivo })

  if (roll.status === 'VOIDED') return no('Anulado')
  if (roll.status === 'EXHAUSTED') return no('Agotado')
  // Arquitectura se controla por m², no por cantidad de garantías.
  if (roll.product.category === 'ARCHITECTURAL') {
    if (roll.totalM2 == null) return no('Sin m² cargados')
    if (roll.availableM2 != null && roll.availableM2 <= 0) return no('Sin material')
  }
  if (roll.installations.length >= limiteDeInstalaciones(roll.product)) {
    return no('Sin garantías disponibles')
  }
  return { puede: true }
}
