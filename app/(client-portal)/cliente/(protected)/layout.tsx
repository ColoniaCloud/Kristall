import type { Viewport } from 'next'
import { redirect } from 'next/navigation'
import { getClientSession, levelOf } from '@/lib/client-portal/session'
import { contarPedidos } from '@/lib/client-portal/pedidos'
import BandaDemo from '@/components/client-portal/BandaDemo'
import BandaSoporte from '@/components/client-portal/BandaSoporte'
import BottomNav from '@/components/client-portal/BottomNav'
import Sidebar from '@/components/client-portal/Sidebar'
import TopBar from '@/components/client-portal/TopBar'
import RegisterServiceWorker from '@/components/client-portal/RegisterServiceWorker'
import { Toaster } from '@/components/ui/sonner'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // El blanco de la barra superior del panel (--card). Si cambia ese token,
  // cambia acá: es la barra del navegador en celular, y desfasada se ve como
  // un borde de otro color arriba de la pantalla.
  themeColor: '#ffffff',
  colorScheme: 'light',
}

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')

  // Las sesiones emitidas antes de que existieran los niveles no traen el campo;
  // levelOf() las trata como BASIC, que es lo restrictivo.
  const level = levelOf(session)

  // Sin await a propósito: el panel no espera al CRM por este número.
  const pedidos = level === 'INSTALLER' ? contarPedidos(session.contactId) : null

  return (
    <div className="crm-theme flex min-h-screen bg-background text-foreground">
      <Sidebar level={level} pedidos={pedidos} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Arriba de todo y en todas las pantallas: alguien le va a sacar una
            captura a esto y mandarla por WhatsApp. */}
        {session.demo && <BandaDemo />}
        {session.soporte && (
          <BandaSoporte
            operador={session.soporte.operador}
            cliente={session.company ?? session.name}
            venceEn={session.soporte.venceEn}
            activada={session.soporte.activada}
          />
        )}
        <TopBar session={session} />
        {/* El tope de ancho vive acá y no en cada pantalla porque la mitad de
            ellas no lo tenía: en un monitor ancho, una tabla de cuatro
            columnas cortas se estiraba 1300px y leérla era un viaje. 1200px
            es el techo del panel; las pantallas de formulario o de lectura se
            angostan más por su cuenta (`max-w-3xl` en Mi Taller). */}
        {/* El padding de abajo en celular deja lugar a la barra fija. */}
        <main className="flex-1 p-4 pb-[calc(var(--barra-alto)+1rem)] md:p-8">
          <div className="mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
      </div>
      <BottomNav level={level} pedidos={pedidos} />
      <RegisterServiceWorker />
      <Toaster position="top-right" theme="light" />
    </div>
  )
}
