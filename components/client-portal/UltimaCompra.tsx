import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Purchase } from '@/lib/client-portal/api'
import EmptyState from '@/components/client-portal/EmptyState'

/** La última compra en el Inicio; en escritorio, las dos últimas. */
export default function UltimaCompra({ purchases }: { purchases: Purchase[] }) {
  return (
    <section aria-labelledby="ultima-compra" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="ultima-compra" className="font-heading text-lg font-semibold lg:text-xl">
          Última compra
        </h2>
        {purchases.length > 0 && (
          <Link href="/cliente/compras" className="text-[0.9375rem] font-medium underline underline-offset-4">
            Ver todas
          </Link>
        )}
      </div>

      {purchases.length === 0 ? (
        <EmptyState>Todavía no tenés compras registradas.</EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {purchases.slice(0, 2).map((p, i) => (
            <li
              key={p.id}
              className={cn('justify-between gap-3 px-3.5 py-3', i === 0 ? 'flex' : 'hidden lg:flex')}
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-[0.9375rem] font-semibold">
                  {p.items.map((item) => `${item.quantity}× ${item.productName}`).join(', ')}
                </span>
                <span className="text-[0.8125rem] text-muted-foreground">
                  Venta {p.saleNumber}, {formatDate(p.createdAt)}
                </span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{formatCurrency(p.total)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
