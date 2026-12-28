import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getClientSession, levelOf } from '@/lib/client-portal/session'
import { getInstallations } from '@/lib/client-portal/api'
import { loadPortalData } from '@/lib/client-portal/guard'
import InstallationsTable from '@/components/client-portal/InstallationsTable'
import PageHeader from '@/components/client-portal/PageHeader'

export const metadata: Metadata = { title: 'Garantías generadas' }

export default async function InstalacionesPage() {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')
  if (levelOf(session) !== 'INSTALLER') redirect('/cliente/dashboard')

  const installations = await loadPortalData(() => getInstallations(session.contactId))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Garantías generadas"
        description="Las garantías de tus trabajos: cuáles activó tu cliente, cuáles faltan y cuándo vence cada una."
        action={
          <Button asChild className="h-11 px-4">
            <Link href="/cliente/instalaciones/nueva">
              <Plus className="size-4" />
              Generar garantía
            </Link>
          </Button>
        }
      />
      <InstallationsTable installations={installations} />
    </div>
  )
}
