'use client'

import { Suspense, use } from 'react'
import { cn } from '@/lib/utils'

/**
 * El globito de pedidos de turno sin responder.
 *
 * Recibe la promesa sin resolver y tiene su propio `Suspense`: el número llega
 * cuando llega, y el menú se dibuja igual aunque el CRM tarde.
 */
export default function PedidosBadge({
  pedidos,
  id,
  className,
}: {
  /** `null` para quien no tiene taller. */
  pedidos: Promise<number> | null
  id?: string
  className?: string
}) {
  if (!pedidos) return null

  return (
    <Suspense fallback={null}>
      <Globito pedidos={pedidos} id={id} className={className} />
    </Suspense>
  )
}

function Globito({ pedidos, id, className }: { pedidos: Promise<number>; id?: string; className?: string }) {
  const cantidad = use(pedidos)
  // Un cero permanente deja de significar nada y se vuelve invisible.
  if (cantidad === 0) return null

  return (
    <span
      id={id}
      className={cn(
        'min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold tabular-nums text-destructive-foreground',
        className
      )}
    >
      <span aria-hidden="true">{cantidad}</span>
      <span className="sr-only">
        {cantidad === 1 ? '1 pedido sin responder' : `${cantidad} pedidos sin responder`}
      </span>
    </span>
  )
}
