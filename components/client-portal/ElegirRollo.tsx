'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import EmptyState from './EmptyState'
import GenerarGarantiaDialogos from './GenerarGarantiaDialogos'
import { disponibilidadRollo } from '@/lib/client-portal/disponibilidad-rollo'
import { limiteDeInstalaciones } from '@/lib/client-portal/product-category'
import { formatGarantia, plural } from '@/lib/client-portal/taller-format'
import { formatM2 } from '@/lib/obra'
import type { WorkshopStockRoll } from '@/lib/client-portal/workshop'

/** Con más rollos que esto, encontrarlo a ojo ya es trabajo. */
const DESDE_CUANTOS_BUSCAR = 8

function cuantoQueda(roll: WorkshopStockRoll): string {
  if (roll.product.category === 'ARCHITECTURAL') {
    return roll.availableM2 != null ? `${formatM2(roll.availableM2)} libres` : ''
  }
  const max = limiteDeInstalaciones(roll.product)
  if (max === Infinity) return 'Sin límite de garantías'
  return `${roll.installations.length} de ${max} ${max === 1 ? 'garantía usada' : 'garantías usadas'}`
}

/** El primer paso de «Generar garantía»: de qué rollo se cortó. */
export default function ElegirRollo({ rolls }: { rolls: WorkshopStockRoll[] }) {
  // El rollo se guarda entero y acá arriba: los diálogos sobreviven aunque el
  // refresco lo saque de la lista de disponibles.
  const [elegido, setElegido] = useState<WorkshopStockRoll | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const usables: WorkshopStockRoll[] = []
  const noUsables: { roll: WorkshopStockRoll; motivo: string }[] = []
  for (const roll of rolls) {
    const d = disponibilidadRollo(roll)
    if (d.puede) usables.push(roll)
    else noUsables.push({ roll, motivo: d.motivo })
  }

  const conBuscador = usables.length > DESDE_CUANTOS_BUSCAR
  const q = conBuscador ? busqueda.trim().toLowerCase() : ''
  const visibles = q
    ? usables.filter((r) =>
        [r.product.name, r.product.sku, r.fullRollCode].some((v) => v?.toLowerCase().includes(q))
      )
    : usables

  return (
    <div className="flex flex-col gap-4">
      {usables.length === 0 && (
        <EmptyState>
          <p>
            {rolls.length === 0
              ? 'Todavía no tenés rollos asignados. La garantía sale de un rollo tuyo.'
              : 'Ninguno de tus rollos admite una garantía nueva.'}
          </p>
          <Button asChild variant="outline" className="mt-3 h-11 px-4">
            <Link href="/cliente/stock">Ver mis rollos</Link>
          </Button>
        </EmptyState>
      )}

      {conBuscador && (
        <div className="flex max-w-md flex-col gap-1.5">
          <Label htmlFor="buscar-rollo">Buscar rollo</Label>
          <Input
            id="buscar-rollo"
            type="search"
            className="h-11"
            placeholder="Producto, SKU o código"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      )}

      {conBuscador && visibles.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          Ningún rollo coincide con «{busqueda.trim()}».
        </p>
      )}

      {visibles.length > 0 && (
        <ul className="grid gap-2 md:grid-cols-2">
          {visibles.map((r) => (
            <li key={r.id} className="min-w-0">
              <button
                type="button"
                onClick={() => {
                  setElegido(r)
                  setAbierto(true)
                }}
                className="flex h-full min-h-11 w-full flex-col gap-1 rounded-xl border border-border bg-card p-4 text-left transition-colors outline-none hover:border-input hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              >
                <span className="font-heading text-lg leading-tight font-semibold break-words">
                  {r.product.name}
                </span>
                <span className="text-sm break-all text-muted-foreground tabular-nums">{r.fullRollCode}</span>
                <span className="mt-1 flex flex-col text-sm sm:flex-row sm:justify-between sm:gap-3">
                  <span>Garantía: {formatGarantia(r.product.warrantyConfig)}</span>
                  <span className="text-muted-foreground">{cuantoQueda(r)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {noUsables.length > 0 && (
        <details className="rounded-xl border border-border bg-card px-4">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium outline-none focus-visible:outline-2 focus-visible:outline-foreground">
            {plural(noUsables.length, 'rollo que ya no se puede usar', 'rollos que ya no se pueden usar')}
          </summary>
          <ul className="divide-y divide-border border-t border-border">
            {noUsables.map(({ roll, motivo }) => (
              <li key={roll.id} className="flex flex-wrap justify-between gap-x-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{roll.product.name}</span>
                  <span className="block break-all text-muted-foreground tabular-nums">{roll.fullRollCode}</span>
                </span>
                <span className="text-muted-foreground">{motivo}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <GenerarGarantiaDialogos roll={elegido} open={abierto} onOpenChange={setAbierto} />
    </div>
  )
}
