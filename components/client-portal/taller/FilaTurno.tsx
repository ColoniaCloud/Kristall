import Link from 'next/link'
import { formatHora, describirAsset } from '@/lib/client-portal/taller-format'
import type { AgendaEntry } from '@/lib/client-portal/workshop'
import WorkOrderStatusBadge from './WorkOrderStatusBadge'

/** Un turno en una lista del día: la usan el Inicio y el Resumen del taller. */
export default function FilaTurno({ turno }: { turno: AgendaEntry }) {
  return (
    <li>
      <Link
        href={`/cliente/taller/ordenes/${turno.id}`}
        className="flex min-h-[60px] items-center gap-3 bg-card px-3.5 py-2.5 transition-colors outline-none hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground sm:gap-4 sm:p-4"
      >
        <span className="w-12 shrink-0 text-[1.0625rem] font-semibold tabular-nums">
          {formatHora(turno.scheduledAt)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{turno.workshopClient.name}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {describirAsset(turno.asset)}
          </span>
        </span>
        {/* En celular el estado va sobre el número, para no comerse el nombre. */}
        <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
          <WorkOrderStatusBadge status={turno.status} />
          <span className="text-sm text-muted-foreground tabular-nums">#{turno.orderNumber}</span>
        </span>
      </Link>
    </li>
  )
}
