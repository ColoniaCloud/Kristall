import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

/**
 * Las listas del panel: tabla cuando hay lugar, filas apiladas cuando no.
 *
 * Es un solo DOM. Dibujar las dos versiones duplicaría los `id` a los que
 * apuntan las notificaciones, los diálogos con estado y los `data-tour`.
 *
 * El corte mira el ancho del contenedor y no el de la ventana, porque el menú
 * lateral cambia el espacio útil. Los `role` van escritos porque al cambiar el
 * `display` la tabla deja de anunciarse como tabla.
 */

type Zona =
  | 'titulo'
  | 'destacado'
  | 'detalle'
  | 'accion'
  /** Sin dato que mostrar apilada; se sigue leyendo para no correr las columnas. */
  | 'vacia'
  | 'soloAncha'
  | 'soloApilada'

// Las clases van enteras: Tailwind no ve las que se arman por interpolación.
const ANGOSTA = {
  tabla: 'block @2xl:table',
  encabezado: 'sr-only @2xl:not-sr-only',
  cuerpo: 'block @2xl:table-row-group',
  fila: 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 @2xl:table-row @2xl:p-0',
  // El `!` le gana al padding de la primera y última celda que pone el tema.
  celda: 'block min-w-0 whitespace-normal break-words @max-2xl:p-0! @2xl:table-cell @2xl:whitespace-nowrap',
  soloApilado: '@2xl:hidden',
  zonas: {
    titulo: '@max-2xl:col-start-1 @max-2xl:row-start-1 @max-2xl:font-medium',
    destacado:
      '@max-2xl:col-start-2 @max-2xl:row-start-1 @max-2xl:justify-self-end @max-2xl:text-right @max-2xl:font-semibold @max-2xl:whitespace-nowrap',
    detalle: '@max-2xl:col-span-2 @max-2xl:text-xs @max-2xl:text-muted-foreground',
    accion: '@max-2xl:col-span-2 @max-2xl:mt-2',
    vacia: '@max-2xl:sr-only',
    soloAncha: '@max-2xl:hidden',
    soloApilada: '@2xl:hidden',
  },
}

const ANCHA: typeof ANGOSTA = {
  tabla: 'block @4xl:table',
  encabezado: 'sr-only @4xl:not-sr-only',
  cuerpo: 'block @4xl:table-row-group',
  fila: 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 @4xl:table-row @4xl:p-0',
  celda: 'block min-w-0 whitespace-normal break-words @max-4xl:p-0! @4xl:table-cell @4xl:whitespace-nowrap',
  soloApilado: '@4xl:hidden',
  zonas: {
    titulo: '@max-4xl:col-start-1 @max-4xl:row-start-1 @max-4xl:font-medium',
    destacado:
      '@max-4xl:col-start-2 @max-4xl:row-start-1 @max-4xl:justify-self-end @max-4xl:text-right @max-4xl:font-semibold @max-4xl:whitespace-nowrap',
    detalle: '@max-4xl:col-span-2 @max-4xl:text-xs @max-4xl:text-muted-foreground',
    accion: '@max-4xl:col-span-2 @max-4xl:mt-2',
    vacia: '@max-4xl:sr-only',
    soloAncha: '@max-4xl:hidden',
    soloApilada: '@4xl:hidden',
  },
}

function crearLista(clases: typeof ANGOSTA) {
  return {
    Lista({ children }: { children: React.ReactNode }) {
      return (
        <div className="@container">
          <Table role="table" className={clases.tabla}>
            {children}
          </Table>
        </div>
      )
    },
    Encabezado({ children }: { children: React.ReactNode }) {
      return (
        <TableHeader role="rowgroup" className={clases.encabezado}>
          <TableRow role="row">{children}</TableRow>
        </TableHeader>
      )
    },
    Columna({ zona, className, ...props }: React.ComponentProps<'th'> & { zona?: 'soloAncha' | 'soloApilada' }) {
      return <TableHead role="columnheader" className={cn(zona && clases.zonas[zona], className)} {...props} />
    },
    Cuerpo({ children }: { children: React.ReactNode }) {
      return (
        <TableBody role="rowgroup" className={clases.cuerpo}>
          {children}
        </TableBody>
      )
    },
    Fila({ className, ...props }: React.ComponentProps<'tr'>) {
      return <TableRow role="row" className={cn(clases.fila, className)} {...props} />
    },
    Celda({ zona, className, ...props }: React.ComponentProps<'td'> & { zona: Zona }) {
      return <TableCell role="cell" className={cn(clases.celda, clases.zonas[zona], className)} {...props} />
    },
    /** La etiqueta de un valor que solo se entiende solo cuando está la columna. */
    Etiqueta({ children }: { children: React.ReactNode }) {
      return <span className={clases.soloApilado}>{children} </span>
    },
  }
}

/** Tabla desde 672 px de contenedor. */
export const listaAngosta = crearLista(ANGOSTA)
/** Tabla desde 896 px: para las que tienen códigos largos o botones. */
export const listaAncha = crearLista(ANCHA)
