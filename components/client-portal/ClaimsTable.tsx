import { listaAncha } from '@/components/client-portal/ListaAdaptable'
import EmptyState from '@/components/client-portal/EmptyState'
import StatusBadge from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/format'
import type { Claim } from '@/lib/client-portal/api'
import { CLAIM_ISSUE_LABELS } from '@/lib/reclamos'

const { Lista, Encabezado, Columna, Cuerpo, Fila, Celda } = listaAncha

export default function ClaimsTable({ claims }: { claims: Claim[] }) {
  if (claims.length === 0) {
    return <EmptyState>Todavía no cargaste reclamos.</EmptyState>
  }

  return (
    <Lista>
      <Encabezado>
        <Columna>Instalación</Columna>
        <Columna>Problema</Columna>
        <Columna>Descripción</Columna>
        <Columna>Fecha</Columna>
        <Columna>Estado</Columna>
      </Encabezado>
      <Cuerpo>
        {claims.map((c) => (
          <Fila key={c.id}>
            <Celda zona="detalle" className="font-medium">{c.installation.installationCode}</Celda>
            <Celda zona="titulo">
              {/* Null en los reclamos anteriores a octubre 2026, que eran solo texto. */}
              {c.issueType ? (
                CLAIM_ISSUE_LABELS[c.issueType]
              ) : (
                <>
                  <span className="@4xl:hidden">Reclamo</span>
                  <span className="text-muted-foreground @max-4xl:hidden">—</span>
                </>
              )}
              {c.affectedPanes && (
                <span className="block text-xs font-normal text-muted-foreground">
                  {c.affectedPanes} {c.affectedPanes === 1 ? 'paño' : 'paños'}
                </span>
              )}
            </Celda>
            <Celda zona="detalle" className="@4xl:max-w-xs @4xl:whitespace-normal">{c.description}</Celda>
            <Celda zona="detalle">{formatDate(c.createdAt)}</Celda>
            <Celda zona="destacado">
              <StatusBadge status={c.status} />
            </Celda>
          </Fila>
        ))}
      </Cuerpo>
    </Lista>
  )
}
