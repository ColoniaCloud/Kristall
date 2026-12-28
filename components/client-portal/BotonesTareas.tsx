import Link from 'next/link'
import {
  Bell,
  ClipboardList,
  Inbox,
  PackageSearch,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tags,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AccessLevel } from '@/lib/client-portal/session'
import PedidosBadge from '@/components/client-portal/PedidosBadge'

interface Tarea {
  href: string
  titulo: string
  detalle: string
  icono: LucideIcon
  contador?: React.ReactNode
  className?: string
}

const GLOBITO =
  'absolute top-3 right-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-[0.8125rem] font-semibold tabular-nums text-primary-foreground'

/** El Inicio organizado por lo que se viene a hacer, según el nivel. */
export default function BotonesTareas({
  level,
  pedidos,
  enTaller,
  sinLeer,
}: {
  level: AccessLevel
  /** `null` para quien no tiene taller. */
  pedidos: Promise<number> | null
  /** Trabajos en proceso hoy; `null` si el CRM no contestó el resumen. */
  enTaller: number | null
  sinLeer: number | null
}) {
  const notificaciones: Tarea = {
    href: '/cliente/notificaciones',
    titulo: 'Notificaciones',
    detalle: 'Avisos de Kristall',
    icono: Bell,
    // Un cero permanente deja de significar nada.
    contador: sinLeer ? (
      <span className={GLOBITO}>
        <span aria-hidden="true">{sinLeer}</span>
        <span className="sr-only">{sinLeer} sin leer</span>
      </span>
    ) : null,
  }
  const compras: Tarea = {
    href: '/cliente/compras',
    titulo: 'Compras',
    detalle: 'Historial y pagos',
    icono: ShoppingBag,
  }

  const porNivel: Record<AccessLevel, { columnas: string; tareas: Tarea[] }> = {
    INSTALLER: {
      columnas: 'md:grid-cols-3 lg:grid-cols-5',
      tareas: [
        // En escritorio ya está en la cabecera.
        { href: '/cliente/taller/ordenes/nueva', titulo: 'Nueva orden', detalle: 'Cargar un trabajo', icono: Plus, className: 'lg:hidden' },
        { href: '/cliente/instalaciones/nueva', titulo: 'Generar garantía', detalle: 'Desde un rollo tuyo', icono: ShieldCheck },
        {
          href: '/cliente/taller/turnos',
          titulo: 'Pedidos de turno',
          detalle: 'Por confirmar',
          icono: Inbox,
          contador: <PedidosBadge pedidos={pedidos} className={GLOBITO} />,
        },
        {
          href: '/cliente/taller/ordenes',
          titulo: 'Órdenes',
          detalle: enTaller === null ? 'Los trabajos del taller' : `${enTaller} en el taller ahora`,
          icono: ClipboardList,
        },
        { href: '/cliente/stock', titulo: 'Mis rollos', detalle: 'Lo que tenés en stock', icono: PackageSearch },
        { href: '/cliente/taller/clientes', titulo: 'Clientes', detalle: 'Los de tu taller', icono: Users },
      ],
    },
    RESELLER: {
      columnas: 'lg:grid-cols-4',
      tareas: [
        { href: '/cliente/precios', titulo: 'Mis precios', detalle: 'Con tu descuento', icono: Tags },
        { href: '/cliente/stock', titulo: 'Mis rollos', detalle: 'Copiar link de garantía', icono: PackageSearch },
        compras,
        notificaciones,
      ],
    },
    BASIC: {
      columnas: 'md:grid-cols-3',
      tareas: [
        compras,
        { href: '/cliente/cuenta', titulo: 'Saldo y pagos', detalle: 'Tu cuenta corriente', icono: Wallet },
        // La tercera ocupa la fila entera en dos columnas, para no dejar hueco.
        { ...notificaciones, className: 'col-span-2 md:col-span-1' },
      ],
    },
  }

  const { columnas, tareas } = porNivel[level]

  return (
    <nav aria-label="Qué querés hacer">
      <ul className={cn('grid grid-cols-2 gap-2', columnas)}>
        {tareas.map(({ href, titulo, detalle, icono: Icono, contador, className }) => (
          <li key={href} className={className}>
            <Link
              href={href}
              className="relative flex h-full min-h-[94px] flex-col gap-2.5 rounded-xl border border-border bg-card p-3.5 transition-colors outline-none hover:border-input hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              <Icono aria-hidden="true" className="size-7 text-[#D42A30]" strokeWidth={1.5} />
              <span className="flex flex-col gap-0.5">
                <span className="leading-tight font-semibold">{titulo}</span>
                <span className="text-[0.8125rem] leading-snug text-muted-foreground">{detalle}</span>
              </span>
              {contador}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
