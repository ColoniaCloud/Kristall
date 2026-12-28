import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getClientSession, levelOf } from '@/lib/client-portal/session'
import { getWorkshopStock } from '@/lib/client-portal/workshop'
import { loadPortalData } from '@/lib/client-portal/guard'
import ElegirRollo from '@/components/client-portal/ElegirRollo'
import PageHeader from '@/components/client-portal/PageHeader'

export const metadata: Metadata = { title: 'Generar garantía' }

export default async function GenerarGarantiaPage() {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')
  if (levelOf(session) !== 'INSTALLER') redirect('/cliente/dashboard')

  const rolls = await loadPortalData(() => getWorkshopStock(session.contactId))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Generar garantía"
        description="Elegí el rollo que usaste. Después cargás los datos del trabajo y le mandás la garantía a tu cliente."
      />
      <ElegirRollo rolls={rolls} />
    </div>
  )
}
