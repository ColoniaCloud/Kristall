'use client'

import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { TABS, leerTab, type Tab } from './configuracion-tabs'

/**
 * Las cuatro secciones de Configuración, en tabs en vez de todas apiladas.
 *
 * Recibe cada sección ya renderizada (Server Components) y solo decide cuál
 * mostrar — nada se remonta al cambiar de tab (se esconde con `hidden`, no se
 * desmonta), mismo criterio que usa `TurnoWizard` en polarizar para no perder
 * el estado de un formulario a medio llenar si el instalador va y vuelve.
 */
export default function ConfiguracionTabs({
  general,
  pagina,
  album,
  servicios,
  tabInicial = 'general',
}: {
  general: React.ReactNode
  pagina: React.ReactNode
  album: React.ReactNode
  servicios: React.ReactNode
  /**
   * En demostración arranca en "pagina": 3 de los 4 pasos del recorrido
   * guiado de esta pantalla viven ahí (rubros/modalidades/handle), y un paso
   * cuyo ancla está en una tab que no es la activa se saltea en silencio
   * (ver `Recorrido.tsx`) — así llegan.
   *
   * Manda solo cuando la URL no trae `?tab=`.
   */
  tabInicial?: Tab
}) {
  // La pestaña vive en la URL para que un link del menú («Tu página») la cambie
  // aunque ya se esté en Configuración. replaceState no va al servidor ni
  // remonta nada.
  const activa = leerTab(useSearchParams().get('tab')) ?? tabInicial
  const contenido: Record<Tab, React.ReactNode> = { general, pagina, album, servicios }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-x-1 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => window.history.replaceState(null, '', `?tab=${t.key}`)}
            aria-current={activa === t.key}
            className={cn(
              'shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
              activa === t.key
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {TABS.map((t) => (
        <div key={t.key} className={activa === t.key ? 'contents' : 'hidden'}>
          {contenido[t.key]}
        </div>
      ))}
    </div>
  )
}
