/**
 * Las secciones de Configuración. Aparte del componente porque la página (de
 * servidor) valida `?tab=` contra esta lista, y desde un módulo `use client`
 * no podría leerla.
 */
export const TABS = [
  { key: 'general', label: 'General' },
  { key: 'pagina', label: 'Página pública' },
  { key: 'album', label: 'Álbum de fotos' },
  { key: 'servicios', label: 'Servicios' },
] as const

export type Tab = (typeof TABS)[number]['key']

export function leerTab(valor: unknown): Tab | undefined {
  return TABS.find((t) => t.key === valor)?.key
}
