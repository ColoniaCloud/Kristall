'use client'

import { useState } from 'react'
import { Plus, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import GenerarGarantiaDialogos from './GenerarGarantiaDialogos'
import RollDetailsDialog from './RollDetailsDialog'
import type { WorkshopStockRoll } from '@/lib/client-portal/workshop'
import { limiteDeInstalaciones } from '@/lib/client-portal/product-category'
import { disponibilidadRollo } from '@/lib/client-portal/disponibilidad-rollo'
import { formatM2 } from '@/lib/obra'

/**
 * Las dos acciones de una fila de stock: ver la ficha del rollo y generar una
 * garantía.
 *
 * Generar abre un formulario y no crea de un clic: el instalador carga los
 * datos con el auto adelante, que es cuando la patente se lee bien.
 */
export default function CreateInstallationAction({ roll }: { roll: WorkshopStockRoll }) {
  const [formOpen, setFormOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const usadas = roll.installations.length
  // Infinity si el producto no tiene tope.
  const max = limiteDeInstalaciones(roll.product)
  const disponibilidad = disponibilidadRollo(roll)
  const etiqueta =
    roll.product.category !== 'ARCHITECTURAL'
      ? `Generar garantía (${max === Infinity ? usadas : `${usadas}/${max}`})`
      : roll.totalM2 == null
        ? 'Sin m² cargados'
        : `Generar garantía (${formatM2(roll.availableM2 ?? 0)} libres)`

  return (
    // Apilada: si no entran los dos en una fila, cada uno pasa a ocupar la suya;
    // el grow desparejo hace que, juntos, el sobrante se lo lleve «Generar».
    <div className="flex items-center justify-end gap-2 @max-4xl:flex-wrap @max-4xl:justify-start">
      <Button variant="outline" size="sm" className="@max-4xl:h-11 @max-lg:grow" onClick={() => setDetailsOpen(true)}>
        <Eye className="size-3.5" />
        Ver rollo
      </Button>

      <Button
        data-tour="generar-instalacion"
        size="sm"
        className="@max-4xl:h-11 @max-lg:grow-[999]"
        onClick={() => setFormOpen(true)}
        disabled={!disponibilidad.puede}
      >
        <Plus className="size-3.5" />
        {etiqueta}
      </Button>

      <RollDetailsDialog roll={roll} open={detailsOpen} onOpenChange={setDetailsOpen} />
      <GenerarGarantiaDialogos roll={roll} open={formOpen} onOpenChange={setFormOpen} />
    </div>
  )
}
