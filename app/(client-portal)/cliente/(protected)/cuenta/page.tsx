import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getClientSession } from '@/lib/client-portal/session'
import { getAccount, getPaymentDeclarations } from '@/lib/client-portal/api'
import { loadPortalData } from '@/lib/client-portal/guard'
import AccountStatement from '@/components/client-portal/AccountStatement'
import RegisterPaymentDialog from '@/components/client-portal/RegisterPaymentDialog'
import { Button } from '@/components/ui/button'
import { Wallet } from 'lucide-react'
import PageHeader from '@/components/client-portal/PageHeader'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Saldo y pagos' }

export default async function CuentaPage() {
  const session = await getClientSession()
  if (!session) redirect('/cliente/ingresar')

  const [account, declarations] = await Promise.all([
    loadPortalData(() => getAccount(session.contactId)),
    loadPortalData(() => getPaymentDeclarations(session.contactId)),
  ])
  return (
    // pb en celular: con el botón de pago fijo, deja lugar para que no tape el
    // último renglón de la tabla de pagos declarados. La barra de navegación ya
    // la contempla el layout.
    <div className={cn('flex flex-col gap-8', account.pendingSales.length > 0 && 'pb-20 md:pb-0')}>
      <PageHeader
        title="Saldo y pagos"
        description="Tus compras, tus pagos y el saldo, movimiento por movimiento."
        action={
          account.pendingSales.length > 0 ? (
            <RegisterPaymentDialog pendingSales={account.pendingSales} abreDesdeUrl />
          ) : undefined
        }
      />
      <AccountStatement account={account} declarations={declarations} />

      {/* En celular el botón de la cabecera se va de pantalla apenas empezás a
          scrollear, y esta pantalla es larga: cuotas, movimientos y pagos
          declarados. La acción queda al alcance del pulgar todo el tiempo.
          Solo acá y solo cuando hay algo para pagar. Va apoyado sobre la barra
          de navegación, no encima de ella. */}
      {account.pendingSales.length > 0 && (
        <div className="fixed inset-x-0 bottom-(--barra-alto) z-40 border-t border-border bg-card px-4 py-3 md:hidden">
          <RegisterPaymentDialog
            pendingSales={account.pendingSales}
            trigger={
              <Button size="lg" className="h-12 w-full gap-2 text-base font-semibold">
                <Wallet className="size-5" />
                Registrar un pago
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}
