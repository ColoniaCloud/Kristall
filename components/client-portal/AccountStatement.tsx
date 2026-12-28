import { listaAngosta } from '@/components/client-portal/ListaAdaptable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/client-portal/EmptyState'
import RegisterPaymentDialog from '@/components/client-portal/RegisterPaymentDialog'
import MonthlyTotalCard from '@/components/client-portal/MonthlyTotalCard'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { totalesPorMes, mesActual } from '@/lib/client-portal/account-months'
import type {
  ClientAccount,
  AccountPlan,
  InstallmentStatus,
  PaymentDeclaration,
  PaymentDeclarationStatus,
} from '@/lib/client-portal/api'

const { Lista, Encabezado, Columna, Cuerpo, Fila, Celda, Etiqueta } = listaAngosta

const DECLARATION_STATUS_LABEL: Record<PaymentDeclarationStatus, string> = {
  PENDING: 'Pendiente de revisión',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Rechazado',
}

const DECLARATION_STATUS_VARIANT: Record<PaymentDeclarationStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PENDING: 'outline',
  CONFIRMED: 'default',
  REJECTED: 'destructive',
}

const STATUS_LABEL: Record<InstallmentStatus, string> = {
  PENDING: 'Pendiente',
  PARTIAL: 'Parcial',
  PAID: 'Pagada',
  OVERDUE: 'Vencida',
}

const STATUS_VARIANT: Record<InstallmentStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PAID: 'default',
  PARTIAL: 'secondary',
  PENDING: 'outline',
  OVERDUE: 'destructive',
}

const FREQUENCY_LABEL: Record<AccountPlan['frequency'], string> = {
  WEEKLY: 'semanal',
  BIWEEKLY: 'quincenal',
  MONTHLY: 'mensual',
  CUSTOM: 'a medida',
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'good' | 'bad'
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          'text-xl font-semibold tabular-nums',
          tone === 'bad' && 'text-destructive',
          tone === 'good' && 'text-success'
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

/**
 * Cuenta corriente del Cliente.
 *
 * Es la misma vista y el mismo cálculo que ve el operador en el CRM, a
 * propósito: si los números no coincidieran, el panel no serviría.
 */
export default function AccountStatement({
  account,
  declarations,
}: {
  account: ClientAccount
  /** Pagos que el cliente declaró desde el portal, con su estado de revisión. */
  declarations: PaymentDeclaration[]
}) {
  const { summary, entries, plans } = account
  // Negativo = pagó de más o tiene una nota de crédito. Se muestra como saldo a
  // favor, no como deuda cero.
  const aFavor = summary.balance < 0
  const planesVigentes = plans.filter((p) => p.status !== 'CANCELLED')

  // Los dos primeros cards van por mes, no por toda la vida de la cuenta. Se
  // resuelve acá arriba, en el servidor, y no dentro de cada card: es el mismo
  // recorrido de movimientos para los dos, y así el corte de mes no depende de
  // la zona horaria del navegador. Ver `account-months.ts`.
  const totales = totalesPorMes(entries)
  const mesCorriente = mesActual()

  // Sobre qué compras se puede declarar un pago. Una cuota de una venta que no
  // esté acá no lleva botón: ofrecerlo y que el CRM lo rechace después es peor
  // que no ofrecerlo.
  const declarables = new Set(account.pendingSales.map((v) => v.saleId))

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MonthlyTotalCard
          label="Total comprado"
          metrica="comprado"
          totales={totales}
          mesActual={mesCorriente}
        />
        <MonthlyTotalCard
          label="Total pagado"
          metrica="pagado"
          totales={totales}
          mesActual={mesCorriente}
          tone="good"
        />
        <StatCard
          label={aFavor ? 'Saldo a tu favor' : 'Saldo pendiente'}
          value={formatCurrency(Math.abs(summary.balance))}
          tone={aFavor ? 'good' : summary.balance > 0 ? 'bad' : undefined}
        />
        <StatCard
          label="Vencido"
          value={summary.overdueAmount > 0 ? formatCurrency(summary.overdueAmount) : '—'}
          tone={summary.overdueAmount > 0 ? 'bad' : undefined}
          hint={summary.nextDueDate ? `Próximo vencimiento: ${formatDate(summary.nextDueDate)}` : undefined}
        />
      </div>

      {planesVigentes.map((plan) => (
        <section key={plan.id}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-lg font-semibold">Cuotas de la compra #{plan.saleNumber}</h2>
            <Badge variant={plan.status === 'COMPLETED' ? 'default' : 'outline'}>
              {plan.status === 'COMPLETED' ? 'Completado' : 'En curso'}
            </Badge>
            {plan.overdueCount > 0 && (
              <Badge variant="destructive">
                {plan.overdueCount} vencida{plan.overdueCount > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          <p className="mb-3 text-sm text-muted-foreground">
            {plan.installmentCount} cuotas · pago {FREQUENCY_LABEL[plan.frequency]} ·{' '}
            {formatCurrency(plan.financedTotal)}
          </p>
          <Lista>
            <Encabezado>
              <Columna>Cuota</Columna>
              <Columna>Vence</Columna>
              <Columna>Monto</Columna>
              <Columna>Resta</Columna>
              <Columna>Estado</Columna>
              <Columna className="text-right">
                <span className="sr-only">Registrar un pago</span>
              </Columna>
            </Encabezado>
            <Cuerpo>
              {plan.installments.map((c) => {
                const sePuedePagar = c.remaining > 0 && declarables.has(plan.saleId)
                return (
                  // scroll-mt: las notificaciones saltan acá y la barra de arriba la tapaba.
                  <Fila key={c.id} id={`cuota-${c.id}`} className="scroll-mt-24">
                    <Celda zona="titulo" className="font-medium">
                      <Etiqueta>Cuota</Etiqueta>
                      {c.number}/{plan.installmentCount}
                    </Celda>
                    <Celda zona="detalle">
                      <Etiqueta>Vence</Etiqueta>
                      {formatDate(c.dueDate)}
                    </Celda>
                    <Celda zona="destacado">{formatCurrency(c.amount)}</Celda>
                    <Celda zona={c.remaining > 0 && c.remaining !== c.amount ? 'detalle' : 'vacia'}>
                      <Etiqueta>Resta</Etiqueta>
                      {c.remaining > 0 ? formatCurrency(c.remaining) : '—'}
                    </Celda>
                    <Celda zona="detalle">
                      <Badge variant={STATUS_VARIANT[c.status]}>{STATUS_LABEL[c.status]}</Badge>
                    </Celda>
                    {/* La puerta al lado de la cuota, con la compra ya elegida:
                        acá es donde alguien se da cuenta de que tiene que pagar. */}
                    <Celda zona={sePuedePagar ? 'accion' : 'vacia'} className="@2xl:text-right">
                      {sePuedePagar && (
                        <RegisterPaymentDialog
                          pendingSales={account.pendingSales}
                          ventaInicial={plan.saleId}
                          trigger={
                            <Button variant="outline" size="sm" className="@max-2xl:h-11 @max-lg:w-full">
                              Registrar pago
                            </Button>
                          }
                        />
                      )}
                    </Celda>
                  </Fila>
                )
              })}
            </Cuerpo>
          </Lista>
        </section>
      ))}

      <section>
        <h2 className="mb-3 font-heading text-lg font-semibold">Movimientos</h2>
        {entries.length === 0 ? (
          <EmptyState>Todavía no hay movimientos en tu cuenta.</EmptyState>
        ) : (
          <Lista>
            <Encabezado>
              <Columna>Fecha</Columna>
              <Columna>Detalle</Columna>
              <Columna zona="soloApilada">Importe</Columna>
              <Columna zona="soloAncha" className="text-right">Debe</Columna>
              <Columna zona="soloAncha" className="text-right">Haber</Columna>
              <Columna className="text-right">Saldo</Columna>
            </Encabezado>
            <Cuerpo>
              {entries.map((e) => (
                <Fila key={`${e.type}-${e.id}`}>
                  <Celda zona="detalle">{formatDate(e.date)}</Celda>
                  <Celda zona="titulo" className="@2xl:whitespace-normal">{e.description}</Celda>
                  {/* Apilada no hay columnas: un solo importe, con signo y color si entra plata. */}
                  <Celda zona="soloApilada" className={cn('col-start-2 row-start-1 justify-self-end font-semibold whitespace-nowrap', e.credit > 0 && 'text-success')}>
                    {e.credit > 0
                      ? `+${formatCurrency(e.credit)}`
                      : e.debit > 0
                        ? formatCurrency(e.debit)
                        : '—'}
                  </Celda>
                  <Celda zona="soloAncha" className="@2xl:text-right">
                    {e.debit > 0 ? formatCurrency(e.debit) : '—'}
                  </Celda>
                  <Celda zona="soloAncha" className="text-success @2xl:text-right">
                    {e.credit > 0 ? formatCurrency(e.credit) : '—'}
                  </Celda>
                  <Celda
                    zona="detalle"
                    className={cn('font-medium @2xl:text-right', e.balance < 0 && 'text-success')}
                  >
                    <Etiqueta>Saldo</Etiqueta>
                    {formatCurrency(e.balance)}
                  </Celda>
                </Fila>
              ))}
            </Cuerpo>
          </Lista>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          El saldo se calcula como el total de tus compras menos todo lo que pagaste. Si ves un saldo
          a tu favor, es plata que quedó a cuenta para tu próxima compra.
        </p>
      </section>

      {declarations.length > 0 && (
        <section>
          <h2 className="mb-3 font-heading text-lg font-semibold">Pagos declarados</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Lo que avisaste con &quot;Registrar un pago&quot;. Todavía no descuenta de tu saldo
            hasta que lo confirmemos.
          </p>
          <Lista>
            <Encabezado>
              <Columna>Fecha</Columna>
              <Columna>Compra</Columna>
              <Columna>Monto</Columna>
              <Columna>Estado</Columna>
            </Encabezado>
            <Cuerpo>
              {declarations.map((d) => (
                <Fila key={d.id}>
                  <Celda zona="detalle">{formatDate(d.createdAt)}</Celda>
                  <Celda zona="titulo">
                    <Etiqueta>Compra</Etiqueta>#{d.saleNumber}
                  </Celda>
                  <Celda zona="destacado">{formatCurrency(d.amount)}</Celda>
                  <Celda zona="detalle" className="@2xl:whitespace-normal">
                    <Badge variant={DECLARATION_STATUS_VARIANT[d.status]}>
                      {DECLARATION_STATUS_LABEL[d.status]}
                    </Badge>
                    {d.status === 'REJECTED' && d.rejectionReason && (
                      <p className="mt-1 text-xs text-muted-foreground">{d.rejectionReason}</p>
                    )}
                  </Celda>
                </Fila>
              ))}
            </Cuerpo>
          </Lista>
        </section>
      )}
    </div>
  )
}
