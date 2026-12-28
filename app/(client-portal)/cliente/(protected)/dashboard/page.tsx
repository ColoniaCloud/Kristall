import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getClientSession, levelOf } from '@/lib/client-portal/session'
import { getContact, getAccount, getNotifications } from '@/lib/client-portal/api'
import { getWorkshopSummary, getAgenda, getWorkshopSettings } from '@/lib/client-portal/workshop'
import { loadPortalData } from '@/lib/client-portal/guard'
import { listAds } from '@/lib/client-portal/ads'
import { contarPedidos } from '@/lib/client-portal/pedidos'
import { rangoDelDia } from '@/lib/client-portal/taller-format'
import AdRotator from '@/components/client-portal/AdRotator'
import BotonesTareas from '@/components/client-portal/BotonesTareas'
import CuentaResumen from '@/components/client-portal/CuentaResumen'
import PageHeader from '@/components/client-portal/PageHeader'
import UltimaCompra from '@/components/client-portal/UltimaCompra'
import HoyEnElTaller from '@/components/client-portal/taller/HoyEnElTaller'
import TarjetaTuPagina from '@/components/client-portal/taller/TarjetaTuPagina'

export const metadata: Metadata = { title: 'Inicio' }

export default async function DashboardPage() {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')

  const level = levelOf(session)
  // Solo INSTALLER tiene taller: a los demás el CRM les contestaría 403.
  const instalador = level === 'INSTALLER'
  const { desde, hasta } = rangoDelDia()

  // Sin await: el globito llega cuando llega.
  const pedidos = instalador ? contarPedidos(session.contactId) : null

  const [contact, account, summary, turnos, settings, notificaciones, adsDesktop, adsMobile] =
    await Promise.all([
      loadPortalData(() => getContact(session.contactId)),
      loadPortalData(() => getAccount(session.contactId)),
      instalador ? opcional(() => getWorkshopSummary(session.contactId)) : null,
      instalador ? opcional(() => getAgenda(session.contactId, desde, hasta)) : null,
      instalador ? opcional(() => getWorkshopSettings(session.contactId)) : null,
      opcional(() => getNotifications(session.contactId)),
      listAds('desktop/dashboard'),
      listAds('mobile/dashboard'),
    ])

  return (
    // El orden del DOM es el de lectura en celular. En escritorio el instalador
    // tiene taller a la izquierda y cuenta a la derecha; la columna del taller
    // abarca las dos filas de la derecha y la segunda (1fr) absorbe lo que
    // sobre, así ninguna columna le abre huecos a la otra.
    <div
      className={cn(
        'grid grid-cols-1 gap-3 lg:grid-rows-[auto_auto_auto_1fr] lg:items-start lg:gap-x-6',
        instalador ? 'lg:grid-cols-[3fr_2fr]' : 'lg:grid-cols-2'
      )}
    >
      {/* `company` es null para los clientes sin razón social: PageHeader omite
          el renglón. */}
      <div className="min-w-0 lg:col-span-full lg:row-start-1">
        <PageHeader
          title={`Hola, ${contact.firstName}`}
          description={contact.company}
          action={
            instalador ? (
              <Button asChild className="hidden h-12 px-5 text-base font-semibold lg:inline-flex">
                <Link href="/cliente/taller/ordenes/nueva">
                  <Plus className="size-5" />
                  Nueva orden
                </Link>
              </Button>
            ) : undefined
          }
        />
      </div>

      <div
        className={cn(
          'flex min-w-0 flex-col gap-2 lg:row-start-3 lg:mt-3',
          instalador ? 'lg:col-start-2' : 'lg:col-start-1'
        )}
      >
        <h2 className="hidden font-heading text-xl font-semibold lg:block">Tu cuenta con Kristall</h2>
        <CuentaResumen summary={account.summary} pendingSales={account.pendingSales} />
      </div>

      <div className="min-w-0 lg:col-span-full lg:row-start-2">
        <BotonesTareas
          level={level}
          pedidos={pedidos}
          enTaller={summary ? summary.hoy.enProceso : null}
          sinLeer={notificaciones ? notificaciones.filter((n) => !n.read).length : null}
        />
      </div>

      {instalador && (
        // En celular la card va antes que la agenda; en escritorio, después.
        <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-3 lg:mt-3 lg:flex-col-reverse lg:justify-end lg:gap-5">
          {settings && <TarjetaTuPagina settings={settings} demo={Boolean(session.demo)} />}
          <HoyEnElTaller turnos={turnos} summary={summary} />
        </div>
      )}

      <div
        className={cn(
          'flex min-w-0 flex-col gap-4 lg:col-start-2',
          instalador ? 'lg:row-start-4' : 'lg:row-start-3 lg:mt-3'
        )}
      >
        <UltimaCompra purchases={contact.purchases} />

        {/* Publicidad interna: siempre al final, nunca al lado de las tareas.
            Dos tandas porque son dos piezas de diseño distintas. */}
        {adsDesktop.length > 0 && (
          <aside className="mx-auto hidden w-full max-w-xs lg:block">
            <AdRotator ads={adsDesktop} sizes="320px" />
          </aside>
        )}
      </div>

      {adsMobile.length > 0 && (
        <aside className="lg:hidden">
          <AdRotator ads={adsMobile} sizes="100vw" />
        </aside>
      )}
    </div>
  )
}

/**
 * Para los datos de adorno del Inicio: si el CRM no contesta, ese bloque no se
 * dibuja y la pantalla sigue en pie.
 *
 * No pasa por `loadPortalData` a propósito. Aquel cierra la sesión ante un 403,
 * y un 403 del taller —un instalador al que todavía no le crearon el taller,
 * por ejemplo— no es motivo para echar a nadie del panel. El 403 que sí importa,
 * el de acceso revocado, lo levantan getContact y getAccount, que siguen
 * envueltos.
 */
async function opcional<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load()
  } catch (err) {
    console.error('[dashboard] dato opcional no disponible', err)
    return null
  }
}
