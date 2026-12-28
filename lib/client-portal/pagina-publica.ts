/**
 * La dirección de la página pública del instalador, para mostrar y para linkear.
 *
 * En demostración vive bajo /demo/, el mismo prefijo que usa el CRM para sus
 * rutas espejo: sin él, el link lleva a la ruta real, donde el handle no existe.
 */
const BASE_PUBLICA = 'polariz.ar'

export function prefijoPaginaPublica(demo: boolean): string {
  return demo ? `${BASE_PUBLICA}/demo` : BASE_PUBLICA
}
