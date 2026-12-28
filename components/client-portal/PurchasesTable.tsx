import { listaAngosta } from '@/components/client-portal/ListaAdaptable'
import EmptyState from '@/components/client-portal/EmptyState'
import StatusBadge from '@/components/common/StatusBadge'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Purchase } from '@/lib/client-portal/api'

const { Lista, Encabezado, Columna, Cuerpo, Fila, Celda, Etiqueta } = listaAngosta

export default function PurchasesTable({ purchases }: { purchases: Purchase[] }) {
  if (purchases.length === 0) {
    return <EmptyState>Todavía no tenés compras registradas.</EmptyState>
  }

  return (
    <Lista>
      <Encabezado>
        <Columna>Venta</Columna>
        <Columna>Fecha</Columna>
        <Columna>Productos</Columna>
        <Columna>Total</Columna>
        <Columna>Estado de pago</Columna>
      </Encabezado>
      <Cuerpo>
        {purchases.map((p) => (
          <Fila key={p.id}>
            <Celda zona="titulo" className="font-medium">
              <Etiqueta>Compra</Etiqueta>
              {p.saleNumber}
            </Celda>
            <Celda zona="detalle">{formatDate(p.createdAt)}</Celda>
            <Celda zona="detalle" className="@2xl:whitespace-normal">
              {p.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')}
            </Celda>
            <Celda zona="destacado">{formatCurrency(p.total)}</Celda>
            <Celda zona="detalle">
              <StatusBadge status={p.paymentStatus} />
            </Celda>
          </Fila>
        ))}
      </Cuerpo>
    </Lista>
  )
}
