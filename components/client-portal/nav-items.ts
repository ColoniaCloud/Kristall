import {
  Tags,
  Globe,
  LayoutDashboard,
  ShoppingBag,
  Wallet,
  PackageSearch,
  ShieldCheck,
  MessageSquareWarning,
  Bell,
  Wrench,
  CalendarDays,
  ClipboardList,
  Users,
  Inbox,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import type { AccessLevel } from '@/lib/client-portal/session'

/**
 * La única fuente del menú del portal: el menú lateral, la barra del celular y
 * sus hojas «Más» y «+» salen de acá.
 *
 * ─── Por qué cada ítem lista sus niveles ───────────────────────────────────
 *
 * Porque los niveles no son una escalera. `RESELLER` no está por encima ni por
 * debajo de `INSTALLER`: comparte Compras y Saldo y pagos con BASIC, comparte
 * Mis rollos con INSTALLER, y no tiene taller. Con un "nivel mínimo" eso no se
 * puede expresar, y el intento de forzarlo termina dándole el taller a un
 * revendedor o quitándole los rollos.
 *
 * Esconder un ítem NO es la barrera de seguridad: el CRM revalida el nivel en
 * cada endpoint y responde 403. Esto es solo para no mostrarle al Cliente
 * secciones que no le sirven.
 */
const TODOS = ['BASIC', 'INSTALLER', 'RESELLER'] as const satisfies readonly AccessLevel[]
const INSTALADOR = ['INSTALLER'] as const satisfies readonly AccessLevel[]

const GRUPOS = [null, 'Taller', 'Garantías', 'Mi cuenta'] as const

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  niveles: readonly AccessLevel[]
  /** `null` es lo que va suelto, arriba de los grupos. */
  grupo: (typeof GRUPOS)[number]
  /** El `data-tour` del recorrido guiado (ver recorrido.ts). */
  ancla?: string
}

// El orden del array es el orden en pantalla dentro de cada grupo.
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/cliente/dashboard', label: 'Inicio', icon: LayoutDashboard, niveles: TODOS, grupo: null },

  { href: '/cliente/taller', label: 'Resumen del taller', icon: Wrench, niveles: INSTALADOR, grupo: 'Taller' },
  { href: '/cliente/taller/agenda', label: 'Agenda', icon: CalendarDays, niveles: INSTALADOR, grupo: 'Taller' },
  { href: '/cliente/taller/ordenes', label: 'Órdenes', icon: ClipboardList, niveles: INSTALADOR, grupo: 'Taller' },
  { href: '/cliente/taller/turnos', label: 'Pedidos de turno', icon: Inbox, niveles: INSTALADOR, grupo: 'Taller', ancla: 'nav-turnos' },
  { href: '/cliente/taller/clientes', label: 'Clientes', icon: Users, niveles: INSTALADOR, grupo: 'Taller' },
  // Atajo a una pestaña de Configuración. Con `?` en el href nunca coincide con
  // el pathname, así que el que queda marcado es «Configuración».
  { href: '/cliente/taller/configuracion?tab=pagina', label: 'Tu página', icon: Globe, niveles: INSTALADOR, grupo: 'Taller' },
  { href: '/cliente/taller/configuracion', label: 'Configuración', icon: Settings, niveles: INSTALADOR, grupo: 'Taller', ancla: 'nav-configuracion' },

  { href: '/cliente/stock', label: 'Mis rollos', icon: PackageSearch, niveles: ['INSTALLER', 'RESELLER'], grupo: 'Garantías' },
  { href: '/cliente/instalaciones', label: 'Garantías generadas', icon: ShieldCheck, niveles: INSTALADOR, grupo: 'Garantías' },
  { href: '/cliente/reclamos', label: 'Reclamos', icon: MessageSquareWarning, niveles: INSTALADOR, grupo: 'Garantías' },

  // Primero en su grupo: es lo que el revendedor viene a mirar.
  { href: '/cliente/precios', label: 'Mis precios', icon: Tags, niveles: ['RESELLER'], grupo: 'Mi cuenta' },
  { href: '/cliente/cuenta', label: 'Saldo y pagos', icon: Wallet, niveles: TODOS, grupo: 'Mi cuenta' },
  { href: '/cliente/compras', label: 'Compras', icon: ShoppingBag, niveles: TODOS, grupo: 'Mi cuenta' },
  { href: '/cliente/notificaciones', label: 'Notificaciones', icon: Bell, niveles: TODOS, grupo: 'Mi cuenta' },
]

/** Los ítems de un nivel, agrupados. Un grupo sin ítems visibles no aparece. */
export function navGroupsFor(level: AccessLevel) {
  return GRUPOS.map((grupo) => ({
    grupo,
    items: NAV_ITEMS.filter((i) => i.grupo === grupo && i.niveles.includes(level)),
  })).filter((g) => g.items.length > 0)
}

/**
 * El ítem que corresponde a una ruta: el de href más largo entre los que son su
 * prefijo. Así «Resumen del taller» no queda marcado en la agenda, y una orden
 * nueva sigue marcando «Órdenes».
 */
export function activeHref(pathname: string): string | undefined {
  return NAV_ITEMS.filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`)).sort(
    (a, b) => b.href.length - a.href.length
  )[0]?.href
}

/**
 * La barra del celular (máximo 5). El rótulo es más corto que el del menú
 * porque tiene que entrar en una línea a 360px.
 */
export const BARRAS: Record<AccessLevel, readonly ({ href: string; label: string } | 'crear' | 'mas')[]> = {
  INSTALLER: [
    { href: '/cliente/dashboard', label: 'Inicio' },
    { href: '/cliente/taller/agenda', label: 'Agenda' },
    'crear',
    { href: '/cliente/cuenta', label: 'Mi cuenta' },
    'mas',
  ],
  // Sin «Más»: Compras va en la barra porque si no quedaría inalcanzable.
  RESELLER: [
    { href: '/cliente/dashboard', label: 'Inicio' },
    { href: '/cliente/precios', label: 'Precios' },
    { href: '/cliente/stock', label: 'Mis rollos' },
    { href: '/cliente/compras', label: 'Compras' },
    { href: '/cliente/cuenta', label: 'Mi cuenta' },
  ],
  BASIC: [
    { href: '/cliente/dashboard', label: 'Inicio' },
    { href: '/cliente/compras', label: 'Compras' },
    { href: '/cliente/cuenta', label: 'Mi cuenta' },
  ],
}

/** Lo que abre el botón «+» del instalador. */
export const ACCIONES_CREAR: readonly { href: string; label: string; detalle: string; icon: LucideIcon }[] = [
  { href: '/cliente/taller/ordenes/nueva', label: 'Nueva orden', detalle: 'Cargar un trabajo del taller', icon: ClipboardList },
  { href: '/cliente/instalaciones/nueva', label: 'Generar garantía', detalle: 'Elegís el rollo que usaste', icon: ShieldCheck },
  { href: '/cliente/cuenta?informar=pago', label: 'Informar un pago', detalle: 'Avisar una transferencia o un depósito', icon: Wallet },
  { href: '/cliente/reclamos/nuevo', label: 'Hacer un reclamo', detalle: 'Por un problema con un producto', icon: MessageSquareWarning },
]
