import { listaAngosta } from '@/components/client-portal/ListaAdaptable'
import EmptyState from '@/components/client-portal/EmptyState'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Payment } from '@/lib/client-portal/api'

const { Lista, Encabezado, Columna, Cuerpo, Fila, Celda, Etiqueta } = listaAngosta

/** Los códigos que manda el CRM. Uno que no esté acá se muestra tal cual. */
const METODO: Record<string, string> = {
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  CHECK: 'Cheque',
  OTHER: 'Otro',
}

export default function PaymentsTable({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) {
    return <EmptyState>Todavía no registraste pagos.</EmptyState>
  }

  return (
    <Lista>
      <Encabezado>
        <Columna>Venta</Columna>
        <Columna>Fecha</Columna>
        <Columna>Método</Columna>
        <Columna>Monto</Columna>
      </Encabezado>
      <Cuerpo>
        {payments.map((p) => (
          <Fila key={p.id}>
            <Celda zona="detalle" className="font-medium">
              <Etiqueta>Compra</Etiqueta>
              {p.saleNumber}
            </Celda>
            <Celda zona="detalle">{formatDate(p.date)}</Celda>
            <Celda zona="titulo">{METODO[p.method] ?? p.method}</Celda>
            <Celda zona="destacado">{formatCurrency(p.amount)}</Celda>
          </Fila>
        ))}
      </Cuerpo>
    </Lista>
  )
}
