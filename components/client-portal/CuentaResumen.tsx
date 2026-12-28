import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatCurrency, formatDate } from '@/lib/format'
import type { ClientAccount, PendingSale } from '@/lib/client-portal/api'
import RegisterPaymentDialog from '@/components/client-portal/RegisterPaymentDialog'

/**
 * El estado de la cuenta en el Inicio: cuánto se debe y el único «Informar
 * pago» de la pantalla.
 *
 * Sale todo de `account.summary`. `contact.balance` es otra cuenta y mezclarlas
 * puede mostrar dos saldos distintos.
 */
export default function CuentaResumen({
  summary,
  pendingSales,
}: {
  summary: ClientAccount['summary']
  pendingSales: PendingSale[]
}) {
  const vencido = Math.round(summary.overdueAmount) > 0
  // Redondeado igual que se muestra: medio peso de diferencia no es deuda.
  const saldo = Math.round(summary.balance)
  const conDeuda = vencido || saldo > 0
  const puedeInformar = pendingSales.length > 0

  const titulo = vencido
    ? 'Tenés cuotas vencidas'
    : saldo > 0
      ? 'Saldo pendiente'
      : saldo < 0
        ? 'Saldo a favor'
        : 'Estás al día'

  return (
    <section
      aria-label="Estado de cuenta"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4',
        // Casi negro para lo vencido: es lo único que tiene que frenar la vista.
        vencido ? 'bg-[#1A1A1A] text-white' : 'border border-border bg-card'
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p
          className={cn(
            'text-sm font-medium',
            vencido ? 'text-[#FFDA2C]' : saldo > 0 ? 'text-muted-foreground' : 'font-semibold text-success'
          )}
        >
          {titulo}
        </p>
        <p className="font-heading text-[1.75rem] leading-tight font-semibold tabular-nums lg:text-3xl">
          {formatCurrency(vencido ? summary.overdueAmount : Math.abs(saldo))}
        </p>
        {vencido ? (
          <p className="text-[0.8125rem] text-[#C9C9C5]">Saldo total {formatCurrency(summary.balance)}</p>
        ) : (
          saldo > 0 &&
          summary.nextDueDate && (
            <p className="text-[0.8125rem] text-muted-foreground">
              Tu próxima cuota vence el {formatDate(summary.nextDueDate)}
            </p>
          )
        )}
        {/* Si el botón es «Informar pago», el detalle tiene que seguir a un toque. */}
        {conDeuda && puedeInformar && (
          <Link
            href="/cliente/cuenta"
            className={cn(
              'inline-flex min-h-11 w-fit items-center text-sm underline underline-offset-4 outline-offset-2 focus-visible:outline-2',
              vencido ? 'text-[#E4E4E2] focus-visible:outline-white' : 'focus-visible:outline-foreground'
            )}
          >
            Ver detalle
          </Link>
        )}
      </div>

      {puedeInformar ? (
        <RegisterPaymentDialog
          pendingSales={pendingSales}
          trigger={
            <Button
              // Sobre el fondo oscuro va en blanco; el outline no fija color de
              // texto y heredaría el blanco del bloque.
              variant={vencido ? 'outline' : 'default'}
              className={cn(
                'h-12 px-4 text-[0.9375rem] font-semibold',
                vencido && 'text-foreground focus-visible:ring-white/70'
              )}
            >
              Informar pago
            </Button>
          }
        />
      ) : (
        <Button
          asChild
          variant="outline"
          className={cn(
            'h-12 px-4 text-[0.9375rem] font-semibold',
            vencido && 'text-foreground focus-visible:ring-white/70'
          )}
        >
          <Link href="/cliente/cuenta">Ver mi cuenta</Link>
        </Button>
      )}
    </section>
  )
}
