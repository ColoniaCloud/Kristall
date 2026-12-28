import Link from 'next/link'
import { formatMoney, plural } from '@/lib/client-portal/taller-format'
import type { AgendaEntry, WorkshopSummary } from '@/lib/client-portal/workshop'
import FilaTurno from './FilaTurno'

const MAXIMO = 5

/** Los turnos del día y una línea con cómo viene el mes. */
export default function HoyEnElTaller({
  turnos,
  summary,
}: {
  /** `null` si el CRM no contestó la agenda: la lista no se dibuja. */
  turnos: AgendaEntry[] | null
  summary: WorkshopSummary | null
}) {
  // Lo que está en el taller ahora va primero; el resto, por hora.
  const ordenados = turnos
    ?.slice()
    .sort(
      (a, b) =>
        Number(b.status === 'EN_PROCESO') - Number(a.status === 'EN_PROCESO') ||
        Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt)
    )
    .slice(0, MAXIMO)

  return (
    <div className="flex flex-col gap-2">
      {ordenados && (
        <section aria-labelledby="hoy-en-el-taller" className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="hoy-en-el-taller" className="font-heading text-lg font-semibold lg:text-xl">
              Hoy en el taller
            </h2>
            <Link
              href="/cliente/taller/agenda"
              className="text-[0.9375rem] font-medium underline underline-offset-4"
            >
              Ver la agenda
            </Link>
          </div>
          {ordenados.length === 0 ? (
            <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
              No tenés turnos para hoy.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
              {ordenados.map((t) => (
                <FilaTurno key={t.id} turno={t} />
              ))}
            </ul>
          )}
        </section>
      )}

      {summary && (
        <p className="text-[0.9375rem] text-muted-foreground">
          Este mes terminaste{' '}
          {plural(summary.periodo.terminadas, 'trabajo', 'trabajos')} y{' '}
          {Math.round(summary.periodo.porCobrar) > 0
            ? `te quedan ${formatMoney(summary.periodo.porCobrar)} por cobrar`
            : 'no te queda nada por cobrar'}
          .
        </p>
      )}
    </div>
  )
}
