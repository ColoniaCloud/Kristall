import { listaAngosta } from '@/components/client-portal/ListaAdaptable'
import EmptyState from '@/components/client-portal/EmptyState'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/format'
import type { PrecioDeProducto } from '@/lib/client-portal/api'

const { Lista, Encabezado, Columna, Cuerpo, Fila, Celda, Etiqueta } = listaAngosta

/**
 * La lista de precios del revendedor.
 *
 * Muestra las dos cifras —lista y la suya— y no solo la suya, a propósito: ver
 * el ahorro es el argumento de venta, y es lo que le permite explicarle el
 * precio a su propio comprador.
 *
 * Los productos sin descuento **no se esconden**. Un catálogo que solo lista lo
 * descontado deja al revendedor sin saber cuánto cuesta lo demás, que es la
 * mitad de lo que necesita para armar un pedido.
 */
export default function PreciosTable({ items }: { items: PrecioDeProducto[] }) {
  if (items.length === 0) {
    return <EmptyState>No hay productos activos para mostrar.</EmptyState>
  }

  return (
    <Lista>
      <Encabezado>
        <Columna>Producto</Columna>
        <Columna className="text-right">Precio de lista</Columna>
        <Columna className="text-right">Tu precio</Columna>
        <Columna>Descuento</Columna>
      </Encabezado>
      <Cuerpo>
        {items.map((p) => {
          const tiene = p.descuento > 0
          return (
            <Fila key={p.id}>
              <Celda zona="titulo" className="@2xl:whitespace-normal">
                <span className="font-medium">{p.name}</span>
                {p.sku && (
                  <span className="block font-mono text-xs font-normal text-muted-foreground">{p.sku}</span>
                )}
              </Celda>
              <Celda zona={tiene ? 'detalle' : 'vacia'} className="tabular-nums @2xl:text-right">
                {/* Tachado solo cuando hay descuento: tachar un precio que es el
                    que se paga sugiere una rebaja que no existe. */}
                <span className={tiene ? 'text-muted-foreground line-through' : ''}>
                  <Etiqueta>Lista</Etiqueta>
                  {formatCurrency(p.precioLista)}
                </span>
              </Celda>
              <Celda zona="destacado" className="font-semibold tabular-nums @2xl:text-right">
                {formatCurrency(p.precioConDescuento)}
              </Celda>
              <Celda zona="detalle">
                {tiene && p.etiqueta ? (
                  <Badge variant="outline">
                    {p.etiqueta.type === 'FIXED'
                      ? `−${formatCurrency(p.etiqueta.value)}`
                      : `−${p.etiqueta.value}%`}
                  </Badge>
                ) : tiene ? (
                  <Badge variant="outline">Promoción</Badge>
                ) : (
                  <span className="text-sm text-muted-foreground @max-2xl:text-xs">Sin descuento</span>
                )}
              </Celda>
            </Fila>
          )
        })}
      </Cuerpo>
    </Lista>
  )
}
