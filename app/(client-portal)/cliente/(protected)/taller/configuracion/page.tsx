import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getClientSession } from '@/lib/client-portal/session'
import { loadPortalData } from '@/lib/client-portal/guard'
import { getWorkshopSettings, listWorkshopServices, listWorkshopPhotos } from '@/lib/client-portal/workshop'
import { urlImagenTaller } from '@/lib/client-portal/imagen-taller'
import WorkshopSettingsForm from '@/components/client-portal/taller/WorkshopSettingsForm'
import PublicPageForm from '@/components/client-portal/taller/PublicPageForm'
import PhotoAlbumForm from '@/components/client-portal/taller/PhotoAlbumForm'
import ServicesForm from '@/components/client-portal/taller/ServicesForm'
import ConfiguracionTabs from '@/components/client-portal/taller/ConfiguracionTabs'
import { leerTab } from '@/components/client-portal/taller/configuracion-tabs'
import Recorrido from '@/components/client-portal/Recorrido'
import PageHeader from '@/components/client-portal/PageHeader'

export const metadata: Metadata = { title: 'Configuración del taller' }

export default async function ConfiguracionPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>
}) {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')

  // En paralelo: son dos llamadas independientes al CRM y encadenarlas
  // duplicaría el tiempo de carga de la pantalla.
  const [settings, services, photos] = await Promise.all([
    loadPortalData(() => getWorkshopSettings(session.contactId)),
    loadPortalData(() => listWorkshopServices(session.contactId)),
    loadPortalData(() => listWorkshopPhotos(session.contactId)),
  ])

  const tab = leerTab((await searchParams).tab)

  // Las imágenes van por rutas propias: la CSP bloquea el dominio del CRM.
  const logoSrc = settings.logoUrl ? urlImagenTaller('logo') : null
  const heroSrc = settings.heroUrl ? urlImagenTaller('hero') : null
  // El CRM de demostración no sirve la foto de equipo.
  const teamSrc = settings.teamUrl && !session.demo ? urlImagenTaller('team') : null
  const fotos = photos.map((p) => ({ ...p, url: `/api/portal/workshop/photos/${p.id}/imagen` }))

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Recorrido pantalla="configuracion" activo={Boolean(session.demo)} />
      <PageHeader
        title="Configuración del taller"
        description="Cómo te ven tus clientes en las garantías que generás y en tu página pública."
      />
      <ConfiguracionTabs
        tabInicial={tab ?? (session.demo ? 'pagina' : 'general')}
        general={<WorkshopSettingsForm settings={settings} logoSrc={logoSrc} />}
        pagina={
          // En demostración la página pública vive bajo /demo/, que es el
          // espacio que habla con la base de prueba. Sin esto el link lleva a
          // la ruta real, donde el handle no existe.
          <PublicPageForm
            settings={settings}
            heroSrc={heroSrc}
            teamSrc={teamSrc}
            demo={Boolean(session.demo)}
          />
        }
        album={<PhotoAlbumForm photos={fotos} />}
        servicios={
          // El selector de rubro por servicio solo aparece si el taller marco
          // los dos: a quien hace una sola cosa no se le pregunta lo que ya
          // contesto.
          <ServicesForm
            services={services}
            soloRubro={
              settings.doesAutomotive && settings.doesArchitectural
                ? null
                : settings.doesArchitectural
                  ? 'ARCHITECTURAL'
                  : 'AUTOMOTIVE'
            }
          />
        }
      />
    </div>
  )
}
