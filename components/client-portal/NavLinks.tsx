'use client'

import { useId } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { activeHref, navGroupsFor } from './nav-items'
import PedidosBadge from './PedidosBadge'
import type { AccessLevel } from '@/lib/client-portal/session'

/** Los grupos del menú, para el Sidebar y para la hoja «Más» del celular. */
export default function NavLinks({
  level,
  pedidos,
  onNavigate,
  collapsed = false,
  enHoja = false,
}: {
  /** Decide qué secciones se muestran. El CRM igual valida el nivel por su cuenta. */
  level: AccessLevel
  pedidos: Promise<number> | null
  onNavigate?: () => void
  collapsed?: boolean
  /** En la hoja del celular las filas son más altas, para el dedo. */
  enHoja?: boolean
}) {
  const activo = activeHref(usePathname())
  const globitoId = useId()

  return (
    <nav aria-label={enHoja ? 'Todas las secciones' : 'Principal'} className="flex flex-col">
      {navGroupsFor(level).map(({ grupo, items }, i) => (
        <div key={grupo ?? 'inicio'} className="flex flex-col gap-1">
          {collapsed
            ? i > 0 && <hr className="mx-auto my-2 w-8" />
            : grupo && <p className="px-3 pt-4 pb-1 text-xs text-muted-foreground">{grupo}</p>}
          {items.map(({ href, label, icon: Icon, ancla }) => {
            const active = href === activo
            const conPedidos = href === '/cliente/taller/turnos'
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                data-slot="nav-link"
                data-active={active}
                data-tour={ancla}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? label : undefined}
                aria-label={collapsed ? label : undefined}
                // Contraído, el aria-label tapa el contenido: el número se
                // anuncia como descripción.
                aria-describedby={collapsed && conPedidos ? globitoId : undefined}
                className={cn(
                  'relative flex min-h-10 shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  enHoja && 'min-h-12 text-base',
                  collapsed && 'justify-center px-2',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="size-4 shrink-0" />
                {!collapsed && label}
                {conPedidos && (
                  <PedidosBadge
                    pedidos={pedidos}
                    id={globitoId}
                    className={collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'}
                  />
                )}
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
