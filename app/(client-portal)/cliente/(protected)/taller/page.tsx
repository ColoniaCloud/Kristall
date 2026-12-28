import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CalendarClock, Wrench, Plus, Users, ClipboardList } from 'lucide-react'
import { getClientSession } from '@/lib/client-portal/session'
import { loadPortalData } from '@/lib/client-portal/guard'
import { getWorkshopSummary, getAgenda } from '@/lib/client-portal/workshop'
import { Button } from '@/components/ui/button'
import FilaTurno from '@/components/client-portal/taller/FilaTurno'
import { formatMoney, rangoDelDia } from '@/lib/client-portal/taller-format'
import Recorrido from '@/components/client-portal/Recorrido'
import PageHeader from '@/components/client-portal/PageHeader'

export const metadata: Metadata = { title: 'Resumen del taller' }

/**
 * La pantalla que el instalador abre a la mañana: qué hay hoy y qué está en el
 * taller ahora. Nada más — el resto está a un toque de distancia.
 */
export default async function TallerPage() {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')

  const { desde, hasta } = rangoDelDia()

  const [summary, agendaHoy] = await Promise.all([
    loadPortalData(() => getWorkshopSummary(session.contactId)),
    loadPortalData(() => getAgenda(session.contactId, desde, hasta)),
  ])

  const enProceso = agendaHoy.filter((t) => t.status === 'EN_PROCESO')
  const pendientes = agendaHoy.filter((t) => t.status !== 'EN_PROCESO')

  return (
    <div className="flex flex-col gap-6">
      <Recorrido pantalla="taller" activo={Boolean(session.demo)} />
      <PageHeader
        title="Resumen del taller"
        action={
          <Button asChild size="lg">
            <Link href="/cliente/taller/ordenes/nueva">
              <Plus className="size-5" />
              Nueva orden
            </Link>
          </Button>
        }
      />

      <div data-tour="resumen-mes" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta titulo="Turnos de hoy" valor={String(summary.hoy.turnos)} icono={CalendarClock} />
        <Tarjeta titulo="En el taller ahora" valor={String(summary.hoy.enProceso)} icono={Wrench} />
        <Tarjeta titulo="Terminadas este mes" valor={String(summary.periodo.terminadas)} icono={ClipboardList} />
        <Tarjeta
          titulo="Por cobrar del mes"
          valor={formatMoney(summary.periodo.porCobrar)}
          icono={Users}
        />
      </div>

      <Seccion titulo="En el taller ahora" vacio="No hay ningún trabajo en proceso.">
        {enProceso.map((t) => (
          <FilaTurno key={t.id} turno={t} />
        ))}
      </Seccion>

      <Seccion titulo="Turnos de hoy" vacio="No tenés turnos para hoy.">
        {pendientes.map((t) => (
          <FilaTurno key={t.id} turno={t} />
        ))}
      </Seccion>
    </div>
  )
}

function Tarjeta({
  titulo,
  valor,
  icono: Icono,
}: {
  titulo: string
  valor: string
  icono: typeof CalendarClock
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-card p-3 sm:p-4">
      <Icono aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <p className="text-sm leading-snug text-muted-foreground">{titulo}</p>
      {/* mt-auto: los valores de una fila quedan alineados aunque un título parta. */}
      <p className="mt-auto text-lg font-semibold tabular-nums sm:text-xl">{valor}</p>
    </div>
  )
}

function Seccion({
  titulo,
  vacio,
  children,
}: {
  titulo: string
  vacio: string
  children: React.ReactNode[]
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-heading text-lg font-semibold">{titulo}</h2>
      {children.length === 0 ? (
        <p className="text-sm text-muted-foreground">{vacio}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border">
          {children}
        </ul>
      )}
    </section>
  )
}
