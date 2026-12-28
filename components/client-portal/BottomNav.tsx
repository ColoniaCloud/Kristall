'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Plus } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { ACCIONES_CREAR, BARRAS, NAV_ITEMS, activeHref } from './nav-items'
import NavLinks from './NavLinks'
import PedidosBadge from './PedidosBadge'
import type { AccessLevel } from '@/lib/client-portal/session'

const CELDA =
  'relative flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset'

/**
 * La navegación del celular: barra fija abajo, al alcance del pulgar. En
 * escritorio no existe, ahí está el Sidebar.
 */
export default function BottomNav({
  level,
  pedidos,
}: {
  level: AccessLevel
  pedidos: Promise<number> | null
}) {
  const [hoja, setHoja] = useState<'mas' | 'crear' | null>(null)
  const activo = activeHref(usePathname())
  const barra = BARRAS[level]
  // Lo que no tiene botón propio en la barra vive en «Más».
  const enMas = !barra.some((b) => typeof b !== 'string' && b.href === activo)
  const cerrar = () => setHoja(null)

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 flex h-(--barra-alto) border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {barra.map((celda) => {
        if (celda === 'crear') {
          return (
            <Hoja
              key="crear"
              titulo="¿Qué querés hacer?"
              abierta={hoja === 'crear'}
              onCambio={(abierta) => setHoja(abierta ? 'crear' : null)}
              disparador={
                <div className="flex flex-1 items-center justify-center">
                  <SheetTrigger
                    aria-label="Crear"
                    className="flex size-12 items-center justify-center rounded-2xl bg-[#D42A30] text-white outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <Plus className="size-6" />
                  </SheetTrigger>
                </div>
              }
            >
              <ul className="flex flex-col gap-1">
                {ACCIONES_CREAR.map(({ href, label, detalle, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={cerrar}
                      className="flex min-h-12 items-center gap-3 rounded-md px-3 py-2 hover:bg-muted"
                    >
                      <Icon className="size-5 shrink-0" />
                      <span className="flex flex-col">
                        <span className="text-base font-medium">{label}</span>
                        <span className="text-xs text-muted-foreground">{detalle}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Hoja>
          )
        }

        if (celda === 'mas') {
          return (
            <Hoja
              key="mas"
              titulo="Más"
              abierta={hoja === 'mas'}
              onCambio={(abierta) => setHoja(abierta ? 'mas' : null)}
              disparador={
                <SheetTrigger
                  // En celular el recorrido guiado señala este botón: los
                  // links que nombra están adentro de la hoja.
                  data-tour="nav-turnos nav-configuracion"
                  className={cn(CELDA, enMas ? 'font-semibold text-foreground' : 'text-muted-foreground')}
                >
                  {enMas && <Marca />}
                  <span className="relative">
                    <Menu className="size-[22px]" />
                    <PedidosBadge pedidos={pedidos} className="absolute -top-1.5 left-3.5" />
                  </span>
                  Más
                </SheetTrigger>
              }
            >
              <NavLinks level={level} pedidos={pedidos} onNavigate={cerrar} enHoja />
            </Hoja>
          )
        }

        const active = celda.href === activo
        const Icon = NAV_ITEMS.find((i) => i.href === celda.href)!.icon
        return (
          <Link
            key={celda.href}
            href={celda.href}
            aria-current={active ? 'page' : undefined}
            className={cn(CELDA, active ? 'font-semibold text-foreground' : 'text-muted-foreground')}
          >
            {active && <Marca />}
            <Icon className="size-[22px]" />
            {celda.label}
          </Link>
        )
      })}
    </nav>
  )
}

/** La rayita roja de arriba: el activo no depende solo del peso de la letra. */
function Marca() {
  return <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-[#D42A30]" />
}

function Hoja({
  titulo,
  abierta,
  onCambio,
  disparador,
  children,
}: {
  titulo: string
  abierta: boolean
  onCambio: (abierta: boolean) => void
  disparador: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Sheet open={abierta} onOpenChange={onCambio}>
      {disparador}
      {/* crm-theme acá: la hoja se portala fuera del layout del panel. */}
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="crm-theme max-h-[85dvh] gap-0 rounded-t-2xl"
      >
        <SheetTitle className="px-5 pt-4 pb-2">{titulo}</SheetTitle>
        <div className="min-h-0 overflow-y-auto px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}
