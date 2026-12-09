'use client'

import { createContext, useContext, useMemo } from 'react'
import { construirCatalogo, type Catalogo } from '@/lib/catalogo'
import type { CatalogoSerializado } from '@/lib/catalogo-fuente'

const CatalogoContext = createContext<Catalogo | null>(null)

/**
 * Pone el catálogo (leído del CRM en el servidor, ver lib/catalogo-fuente.ts) al
 * alcance de los componentes de cliente. El layout lo lee y lo pasa acá; los
 * índices (líneas, búsqueda por código) se arman una vez en el navegador.
 */
export function CatalogoProvider({ catalogo, children }: { catalogo: CatalogoSerializado; children: React.ReactNode }) {
  const valor = useMemo(
    () => construirCatalogo(catalogo.productos, {
        generadoEl: catalogo.generadoEl,
        fuente: catalogo.fuente,
        dolar: catalogo.dolar,
        logos: catalogo.logos,
      }),
    [catalogo],
  )
  return <CatalogoContext.Provider value={valor}>{children}</CatalogoContext.Provider>
}

export function useCatalogo(): Catalogo {
  const c = useContext(CatalogoContext)
  if (!c) throw new Error('useCatalogo() fuera de <CatalogoProvider>: falta en el layout.')
  return c
}
