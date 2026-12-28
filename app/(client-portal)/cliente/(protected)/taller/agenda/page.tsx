import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getClientSession } from '@/lib/client-portal/session'
import { loadPortalData } from '@/lib/client-portal/guard'
import { getAgenda } from '@/lib/client-portal/workshop'
import { Button } from '@/components/ui/button'
import PageHeader from '@/components/client-portal/PageHeader'
import WorkOrderStatusBadge from '@/components/client-portal/taller/WorkOrderStatusBadge'
import {
  formatHora,
  formatDiaAgenda,
  describirAsset,
  leerFecha,
  lunesDeLaSemana,
  rangoDeDias,
  sumarDias,
  toDateInput,
} from '@/lib/client-portal/taller-format'

export const metadata: Metadata = { title: 'Agenda' }

/**
 * Agenda semanal.
 *
 * La semana se navega por URL (`?semana=YYYY-MM-DD`) y no con estado de
 * cliente: así el instalador puede compartir o marcar una semana concreta, y la
 * pantalla funciona sin JavaScript. Arrastrar para reagendar (que el plan
 * menciona) queda para cuando esto se use de verdad — reagendar con un toque en
 * un teléfono no es arrastrar.
 */
export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string }>
}) {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')

  const { semana } = await searchParams
  const hoyISO = toDateInput(new Date())
  const lunes = lunesDeLaSemana(leerFecha(semana) ?? hoyISO)
  const { desde, hasta } = rangoDeDias(lunes, sumarDias(lunes, 6))

  const turnos = await loadPortalData(() => getAgenda(session.contactId, desde, hasta))

  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
  const anterior = sumarDias(lunes, -7)
  const siguiente = sumarDias(lunes, 7)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Agenda"
        action={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="icon" aria-label="Semana anterior">
              <Link href={`/cliente/taller/agenda?semana=${anterior}`}>
                <ChevronLeft className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/cliente/taller/agenda">Hoy</Link>
            </Button>
            <Button asChild variant="outline" size="icon" aria-label="Semana siguiente">
              <Link href={`/cliente/taller/agenda?semana=${siguiente}`}>
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3">
        {dias.map((clave) => {
          const delDia = turnos.filter((t) => toDateInput(new Date(t.scheduledAt)) === clave)
          const esHoy = clave === hoyISO
          return (
            <section
              key={clave}
              className={
                esHoy
                  ? 'overflow-hidden rounded-lg border-2 border-primary/40 bg-card'
                  : 'overflow-hidden rounded-lg border border-border bg-card'
              }
            >
              <header className="flex items-baseline justify-between border-b border-border px-4 py-2">
                <h2 className="font-medium capitalize">
                  {formatDiaAgenda(clave)}
                </h2>
                {esHoy && <span className="text-xs font-medium text-primary">Hoy</span>}
              </header>
              {delDia.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted-foreground">Sin turnos</p>
              ) : (
                <ul className="divide-y divide-border">
                  {delDia.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/cliente/taller/ordenes/${t.id}`}
                        className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted"
                      >
                        <span className="w-12 shrink-0 font-semibold tabular-nums">
                          {formatHora(t.scheduledAt)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{t.workshopClient.name}</span>
                          <span className="block truncate text-sm text-muted-foreground">
                            {describirAsset(t.asset)}
                          </span>
                          <WorkOrderStatusBadge status={t.status} className="mt-1 flex w-fit sm:hidden" />
                        </span>
                        <WorkOrderStatusBadge status={t.status} className="hidden shrink-0 sm:inline-flex" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
