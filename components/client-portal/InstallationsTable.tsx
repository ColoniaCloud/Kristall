import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { listaAncha } from '@/components/client-portal/ListaAdaptable'
import EmptyState from '@/components/client-portal/EmptyState'
import StatusBadge from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/format'
import type { Installation } from '@/lib/client-portal/api'
import { describirSuperficie } from '@/lib/obra'

const { Lista, Encabezado, Columna, Cuerpo, Fila, Celda, Etiqueta } = listaAncha

/**
 * Cómo reconoce el taller cada trabajo. En arquitectura, la dirección de la
 * obra (acá llega completa: es su propia lista) con la superficie debajo; en
 * automotriz, la descripción que se haya cargado.
 */
function Trabajo({ i }: { i: Installation }) {
  if (i.roll.product.category === 'ARCHITECTURAL' && (i.siteAddress || i.areaM2 != null || i.paneCount != null)) {
    const superficie = describirSuperficie(i.areaM2, i.paneCount)
    return (
      <div className="min-w-0">
        <p className="@4xl:truncate">{i.siteAddress ?? i.assetDescription ?? '—'}</p>
        {superficie && <p className="text-xs font-normal text-muted-foreground">{superficie}</p>}
      </div>
    )
  }
  return <span className={i.assetDescription ? undefined : 'text-muted-foreground'}>{i.assetDescription ?? '—'}</span>
}

export default function InstallationsTable({ installations }: { installations: Installation[] }) {
  if (installations.length === 0) {
    return (
      <EmptyState>
        <p>Todavía no generaste ninguna garantía.</p>
        <Button asChild variant="outline" className="mt-3 h-11 px-4">
          <Link href="/cliente/instalaciones/nueva">Generar garantía</Link>
        </Button>
      </EmptyState>
    )
  }

  return (
    <Lista>
      <Encabezado>
        <Columna>Código</Columna>
        <Columna>Producto</Columna>
        <Columna>Trabajo</Columna>
        <Columna>Estado</Columna>
        <Columna>Activada</Columna>
        <Columna>Vence</Columna>
      </Encabezado>
      <Cuerpo>
        {installations.map((i) => {
          // Apilada, encabeza el trabajo; si no hay nada cargado, el producto.
          const hayTrabajo = Boolean(i.assetDescription || i.siteAddress || i.areaM2 != null || i.paneCount != null)
          return (
            <Fila key={i.id}>
              <Celda zona="detalle" className="font-medium">{i.installationCode}</Celda>
              <Celda zona={hayTrabajo ? 'detalle' : 'titulo'}>{i.roll.product.name}</Celda>
              <Celda zona={hayTrabajo ? 'titulo' : 'vacia'} className="@4xl:max-w-64">
                <Trabajo i={i} />
              </Celda>
              <Celda zona="destacado">
                <StatusBadge status={i.status} />
              </Celda>
              <Celda zona={i.activatedAt ? 'detalle' : 'vacia'}>
                <Etiqueta>Activada</Etiqueta>
                {formatDate(i.activatedAt)}
              </Celda>
              <Celda zona={i.expiresAt ? 'detalle' : 'vacia'}>
                <Etiqueta>Vence</Etiqueta>
                {formatDate(i.expiresAt)}
              </Celda>
            </Fila>
          )
        })}
      </Cuerpo>
    </Lista>
  )
}
