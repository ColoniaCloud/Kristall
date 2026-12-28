import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { prefijoPaginaPublica } from '@/lib/client-portal/pagina-publica'
import { cn } from '@/lib/utils'
import type { WorkshopSettings } from '@/lib/client-portal/workshop'
import FotoPortada from './FotoPortada'

export const HREF_TU_PAGINA = '/cliente/taller/configuracion?tab=pagina'

/** El acceso directo a la página pública: verla y editarla desde el Inicio. */
export default function TarjetaTuPagina({
  settings,
  demo,
}: {
  settings: WorkshopSettings
  demo: boolean
}) {
  const { handle, publicPageEnabled, tieneHero } = settings
  const publicada = Boolean(publicPageEnabled && handle)
  const direccion = `${prefijoPaginaPublica(demo)}/${handle}`

  return (
    <section
      aria-labelledby="tu-pagina"
      className="relative flex min-h-[150px] flex-col justify-end overflow-hidden rounded-2xl bg-[#1A1A1A] lg:min-h-[280px]"
    >
      <FotoPortada
        propia={tieneHero}
        className="absolute inset-0 size-full object-cover object-[50%_42%] lg:object-[50%_55%]"
      />
      <div className="relative flex flex-wrap items-center gap-1.5 bg-[rgba(10,10,10,0.78)] py-2.5 pr-2.5 pl-4 text-white">
        <div className="flex min-w-0 flex-1 basis-40 flex-col">
          <h2 id="tu-pagina" className="font-heading text-lg leading-tight font-semibold">
            Tu página
          </h2>
          <p className={cn('text-[0.8125rem] text-[#E4E4E2]', publicada && 'truncate')}>
            {publicada
              ? direccion
              : handle
                ? 'Todavía no está publicada'
                : 'Creá la página donde tus clientes piden turno'}
          </p>
        </div>
        {publicada && (
          <a
            href={`https://${direccion}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Ver tu página"
            className="flex size-11 shrink-0 items-center justify-center rounded-lg outline-none hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
          >
            <ExternalLink aria-hidden="true" className="size-5" />
          </a>
        )}
        <Button
          asChild
          variant="outline"
          className="h-11 px-4 text-[0.9375rem] font-semibold text-foreground focus-visible:ring-white/70"
        >
          <Link href={HREF_TU_PAGINA}>{handle ? 'Editar' : 'Crear tu página'}</Link>
        </Button>
      </div>
    </section>
  )
}
