/**
 * Catálogo Kristall Film — tipos y armado del catálogo que usa toda la UI.
 *
 * Los productos salen del CRM (`GET {CRM_BASE_URL}/api/public/catalog`): ahí se
 * decide qué se publica, a qué precio y con qué ficha técnica. Los lee
 * `lib/catalogo-fuente.ts` en el servidor, con caché de unos minutos y una copia
 * de respaldo en `data/catalogo.json` (la refresca `scripts/sync-catalogo.mjs` en
 * cada build). Hasta diciembre 2026 la fuente era una planilla de Drive.
 *
 * Este archivo no lee nada: arma un `Catalogo` a partir de la lista de
 * productos, y lo usan igual el servidor (`getCatalogo()`) y el navegador
 * (`useCatalogo()`, de components/catalogo/CatalogoProvider).
 *
 * Lo que SÍ vive acá es la capa editorial que el CRM no tiene: a qué clave de
 * i18n apunta la descripción de cada línea, y el orden de las líneas. Las
 * descripciones en sí están en i18n/messages/{es,en,de,pt}.json bajo `products`.
 */
export type Nicho = 'autos' | 'arquitectura'
export type Categoria = 'standard' | 'premium'

export const NICHOS: Nicho[] = ['autos', 'arquitectura']
export const CATEGORIAS: Categoria[] = ['standard', 'premium']

/** Cómo se mide el espesor: capas (ply), milésimas de pulgada (mil) o micrones. Es el contrato con el CRM. */
export const UNIDADES_ESPESOR = ['ply', 'mil', 'micrones'] as const
export type UnidadEspesor = (typeof UNIDADES_ESPESOR)[number]

/** La unidad como se lee en pantalla: «micrones» cambia con el idioma, las otras no. */
export function unidadEspesorTexto(unidad: UnidadEspesor, micrones: string): string {
  return unidad === 'micrones' ? micrones : unidad
}

export interface Espesor {
  valor: number
  unidad: UnidadEspesor
}

/** Un producto = un código Kristall (el SKU del CRM). */
export interface Producto {
  codigo: string
  /** Nombre en el CRM, ej. "Kryon Nano Carbono 80". Null en el respaldo viejo. Para mostrar, usar productoNombre(). */
  nombreCrm: string | null
  linea: string
  lineaSlug: string
  nicho: Nicho
  categoria: Categoria
  tecnologia: string | null
  vlt: number | null
  uvr: number | null
  ir: number | null
  garantiaAnios: number | null
  espesor: Espesor | null
  /** Precio final al público (USD, con IVA). Null = «Consultá el precio». */
  precio: Precio | null
  /** Hay stock en el CRM. */
  disponible: boolean
  actualizadoEl: string | null
}

export interface Precio {
  /** Lo que se paga, en dólares y con IVA. */
  usd: number
  /** Precio sin la promoción, para mostrar tachado. Null si no hay promoción. */
  usdAntes: number | null
  /** Medida del rollo, ej. "30 m × 1,52 m". Null si el CRM no tiene las medidas. */
  medida: string | null
}

/** Una línea = todos los productos que comparten línea en el CRM. */
export interface Linea {
  slug: string
  nombre: string
  nicho: Nicho
  categoria: Categoria
  tecnologia: string
  garantiaAnios: number | null
  /** Clave i18n de la descripción (namespace `products`). Null = línea nueva sin texto todavía. */
  descKey: string | null
  /**
   * Versión del logo subido en el CRM (cambia con cada subida). Null = el CRM
   * no tiene logo para la línea y se usa el archivo fijo de `public/`.
   * Ver lineaLogoSrc().
   */
  logoVersion: string | null
  productos: Producto[]
}

/** slug de línea → versión de su logo en el CRM. Llega en `lineas` del catálogo. */
export type LogosDeLineas = Record<string, string>

/** Lee `lineas` del catálogo del CRM. Descarta lo que no tenga forma: un dato roto no tumba el sitio. */
export function normalizarLogos(crudas: unknown): LogosDeLineas {
  const logos: LogosDeLineas = {}
  if (!Array.isArray(crudas)) return logos
  for (const l of crudas as { slug?: unknown; logoVersion?: unknown }[]) {
    if (typeof l?.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(l.slug)) continue
    if (typeof l.logoVersion !== 'string' || !/^[a-z0-9]{1,20}$/.test(l.logoVersion)) continue
    logos[l.slug] = l.logoVersion
  }
  return logos
}

/**
 * Clave i18n de descripción por línea. Es
 * editorial (no viene del CRM): una línea nueva que se publique desde el CRM
 * aparece igual, sin descripción, hasta que se sume acá con su traducción.
 */
const DESC_KEY_BY_SLUG: Record<string, string> = {
  klass: 'cat_klass_desc',
  kortex: 'cat_kortex_desc',
  kron: 'cat_kron_desc',
  klar: 'cat_klar_desc',
  kryon: 'cat_kryon_desc',
  kore: 'cat_kore_desc',
  karbon: 'cat_karbon_desc',
  'keram-x': 'cat_keramx_desc',
  krypton: 'cat_krypton_desc',
  ppf: 'cat_ppf_desc',
  kaiser: 'cat_kaiser_desc',
  'kreflect-silver': 'cat_kreflect_silver_desc',
  klear: 'cat_klear_desc',
  knight: 'cat_knight_desc',
  'kwhite-matte': 'cat_kwhite_matte_desc',
  'kdecor-stripe': 'cat_kdecor_stripe_desc',
}

/** Lo que publica el CRM de cada producto, tal como llega por la API. */
export interface ProductoCrm {
  codigo: string
  nombre?: string
  linea: string
  nicho: Nicho
  categoria: Categoria
  tecnologia: string | null
  vlt: number | null
  uvr: number | null
  ir: number | null
  garantiaAnios: number | null
  espesor: Espesor | null
  precio?: Precio | null
  disponible?: boolean
  actualizadoEl?: string
}

export function slugify(nombre: string): string {
  return nombre
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * La línea en el CRM es texto libre, y es fácil cargar el nombre del producto
 * («Kryon 80») en vez del de la línea («Kryon»). Eso parte la línea en dos y la
 * deja sin foto, logo ni descripción. Si al sacar el número del final queda una
 * línea conocida, es esa; un nombre que no conocemos se respeta tal cual.
 */
function lineaCanonica(linea: string): string {
  if (DESC_KEY_BY_SLUG[slugify(linea)]) return linea
  const sinNumero = linea.replace(/[\s_-]+\d{1,3}\s*%?$/, '')
  return DESC_KEY_BY_SLUG[slugify(sinNumero)] ? sinNumero : linea
}

/**
 * Normaliza lo que llega del CRM (o de la copia de respaldo, que puede ser del
 * formato viejo de la planilla, sin precio). Descarta lo que no sirve en vez de
 * romper la página: un producto mal cargado en el CRM no puede tumbar el sitio.
 */
export function normalizarProductos(crudos: unknown): Producto[] {
  if (!Array.isArray(crudos)) return []
  const vistos = new Set<string>()
  const productos: Producto[] = []
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  for (const x of crudos as Partial<ProductoCrm>[]) {
    const codigo = typeof x?.codigo === 'string' ? x.codigo.trim() : ''
    const linea = typeof x?.linea === 'string' ? lineaCanonica(x.linea.trim()) : ''
    if (!codigo || !linea || !slugify(linea) || vistos.has(codigo.toLowerCase())) continue
    if (x.nicho !== 'autos' && x.nicho !== 'arquitectura') continue
    vistos.add(codigo.toLowerCase())
    const precio =
      x.precio && typeof x.precio.usd === 'number' && x.precio.usd > 0
        ? {
            usd: x.precio.usd,
            usdAntes:
              typeof x.precio.usdAntes === 'number' && x.precio.usdAntes > x.precio.usd ? x.precio.usdAntes : null,
            medida: typeof x.precio.medida === 'string' ? x.precio.medida : null,
          }
        : null
    const espesor =
      x.espesor && typeof x.espesor.valor === 'number' && UNIDADES_ESPESOR.includes(x.espesor.unidad)
        ? { valor: x.espesor.valor, unidad: x.espesor.unidad as UnidadEspesor }
        : null
    productos.push({
      codigo,
      nombreCrm: typeof x.nombre === 'string' && x.nombre.trim() ? x.nombre.trim() : null,
      linea,
      lineaSlug: slugify(linea),
      nicho: x.nicho,
      categoria: x.categoria === 'premium' ? 'premium' : 'standard',
      tecnologia: typeof x.tecnologia === 'string' && x.tecnologia.trim() ? x.tecnologia.trim() : null,
      vlt: num(x.vlt),
      uvr: num(x.uvr),
      ir: num(x.ir),
      garantiaAnios: num(x.garantiaAnios),
      espesor,
      precio,
      disponible: x.disponible === true,
      actualizadoEl: typeof x.actualizadoEl === 'string' ? x.actualizadoEl : null,
    })
  }
  return productos
}

/**
 * Orden editorial de las líneas (el de la planilla, que es el del home): autos
 * de la más accesible a la más alta, y después arquitectura. Una línea que no
 * está acá va al final de su nicho, en orden alfabético.
 */
const ORDEN_LINEAS = [
  'klass', 'kron', 'kore', 'karbon', 'keram-x', 'krypton', 'ppf',
  'kaiser', 'kreflect-silver', 'klear', 'knight', 'kwhite-matte', 'kdecor-stripe',
]

/** Agrupa productos en líneas, en el orden editorial. */
function construirLineas(productos: Producto[], logos: LogosDeLineas): Linea[] {
  const porSlug = new Map<string, Producto[]>()
  for (const p of productos) {
    if (!porSlug.has(p.lineaSlug)) porSlug.set(p.lineaSlug, [])
    porSlug.get(p.lineaSlug)!.push(p)
  }

  const posicion = (slug: string) => {
    const i = ORDEN_LINEAS.indexOf(slug)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  const nichoDe = (slug: string) => (porSlug.get(slug)![0].nicho === 'autos' ? 0 : 1)
  const orden = [...porSlug.keys()].sort(
    (a, b) => nichoDe(a) - nichoDe(b) || posicion(a) - posicion(b) || a.localeCompare(b),
  )

  return orden.map((slug) => {
    // Todo grid de producto se lee de acá: se ordena una sola vez, de más
    // bajo a más alto VLT, para que la UI nunca tenga que reordenar por su
    // cuenta. Los que no tienen VLT (seguridad, PPF, decorativos) van al final.
    const productosDeLinea = [...porSlug.get(slug)!].sort((a, b) => {
      if (a.vlt == null && b.vlt == null) return a.codigo.localeCompare(b.codigo)
      if (a.vlt == null) return 1
      if (b.vlt == null) return -1
      return a.vlt - b.vlt || a.codigo.localeCompare(b.codigo)
    })
    const [primero] = productosDeLinea
    return {
      slug,
      nombre: primero.linea,
      nicho: primero.nicho,
      categoria: primero.categoria,
      tecnologia: primero.tecnologia ?? '',
      garantiaAnios: primero.garantiaAnios,
      descKey: DESC_KEY_BY_SLUG[slug] ?? null,
      logoVersion: logos[slug] ?? null,
      productos: productosDeLinea,
    }
  })
}

/**
 * El número comercial: el del final del nombre en el CRM («Kryon Nano Carbono
 * 80» → "80", «… 05» → "5"). Puede no coincidir con el VLT: la Kryon 80 mide 75.
 */
function numeroComercial(nombreCrm: string | null): string | null {
  const m = nombreCrm?.match(/\s(\d{1,3})\s*%?\s*$/)
  return m ? String(Number(m[1])) : null
}

/**
 * Nombre comercial de cada producto, ej. "Klass 15", "Klear 8 mil", "Kaiser".
 *
 * Se arma solo con lo que hace falta para distinguirlo de sus hermanos de
 * línea: el número comercial del CRM, o el VLT si el nombre no trae número.
 * Si dos productos de la misma línea comparten ese número (p. ej. Klear 8 mil / 12 mil, ambos VLT 90), se agrega el espesor. Si
 * la línea tiene un solo producto, el nombre de línea alcanza.
 */
function construirNombres(lineas: Linea[]): Record<string, string> {
  const nombres: Record<string, string> = {}
  for (const linea of lineas) {
    const { productos } = linea
    if (productos.length <= 1) {
      for (const p of productos) nombres[p.codigo] = linea.nombre
      continue
    }
    const numero = (p: Producto) => numeroComercial(p.nombreCrm) ?? (p.vlt != null ? `${p.vlt}` : null)
    const numeros = productos.map(numero)
    const numeroEsUnico = numeros.every((n) => n != null) && new Set(numeros).size === productos.length
    for (const p of productos) {
      const etiqueta = numeroEsUnico
        ? numero(p)
        : p.espesor
          ? `${p.espesor.valor} ${p.espesor.unidad}`
          : p.codigo
      nombres[p.codigo] = `${linea.nombre} ${etiqueta}`
    }
  }
  return nombres
}

/** El catálogo armado, con los índices que usa la UI. */
export interface Catalogo {
  /** Cuándo cambió por última vez (ISO). Lo usa el sitemap como lastmod. */
  generadoEl: string | null
  /** De dónde salió: el CRM en vivo, o la copia de respaldo. */
  fuente: 'crm' | 'respaldo'
  /** Pesos por dólar (Banco Nación, venta). Null si no se pudo averiguar: se muestran solo dólares. */
  dolar: number | null
  productos: Producto[]
  lineas: Linea[]
  lineaSlugs: string[]
  getLinea: (slug: string) => Linea | undefined
  lineasPorNicho: (nicho: Nicho) => Linea[]
  productosPorLinea: (slug: string) => Producto[]
  getProducto: (codigo: string) => Producto | undefined
  getProductoBySlug: (slug: string) => Producto | undefined
  productoNombre: (p: Producto) => string
}

export function construirCatalogo(
  productosEnOrden: Producto[],
  meta: { generadoEl: string | null; fuente: Catalogo['fuente']; dolar: number | null; logos?: LogosDeLineas },
): Catalogo {
  const { logos = {}, ...resto } = meta
  const lineas = construirLineas(productosEnOrden, logos)
  // `productos` sigue el orden de las líneas, así los filtros y listados
  // planos muestran lo mismo que las secciones.
  const productos = lineas.flatMap((l) => l.productos)
  const lineaBySlug = new Map(lineas.map((l) => [l.slug, l]))
  const productoByCodigo = new Map(productos.map((p) => [p.codigo, p]))
  const productoBySlug = new Map(productos.map((p) => [productoSlug(p), p]))
  const nombres = construirNombres(lineas)
  return {
    ...resto,
    productos,
    lineas,
    lineaSlugs: lineas.map((l) => l.slug),
    getLinea: (slug) => lineaBySlug.get(slug),
    lineasPorNicho: (nicho) => lineas.filter((l) => l.nicho === nicho),
    productosPorLinea: (slug) => lineaBySlug.get(slug)?.productos ?? [],
    getProducto: (codigo) => productoByCodigo.get(codigo),
    getProductoBySlug: (slug) => productoBySlug.get(slug.toLowerCase()),
    productoNombre: (p) => nombres[p.codigo] ?? p.linea,
  }
}

/** Slug de URL de un producto — su código en minúsculas (ej. KLS05 → kls05). */
export const productoSlug = (p: Pick<Producto, 'codigo'>): string => p.codigo.toLowerCase()

/**
 * Rutas de imagen por línea. El archivo se sube con el nombre del slug, en
 * minúsculas — salvo estas 4 líneas de nombre compuesto, donde el archivo
 * quedó más corto que el slug (decisión editorial al crear los assets, no
 * un error). Si una línea nueva no tiene foto subida, el navegador pide un
 * 404 y next/image cae al layout vacío; no rompe el build.
 */
const ASSET_SLUG_OVERRIDES: Record<string, string> = {
  'keram-x': 'keramx',
  'kreflect-silver': 'kreflect',
  'kwhite-matte': 'kwhite',
  'kdecor-stripe': 'kdecor',
}
const assetSlug = (slug: string): string => ASSET_SLUG_OVERRIDES[slug] ?? slug

/** El logo fijo de la línea, en `public/`. Es el respaldo cuando el CRM no tiene uno. */
export const lineaLogoFijoSrc = (slug: string): string => `/Productos/logo-linea/${assetSlug(slug)}.svg`

/**
 * Logo de una línea. Si se subió uno en el CRM, se sirve desde
 * `/api/catalogo/logo/<slug>/<versión>` (que lo trae del CRM y, si el CRM no
 * responde, redirige al archivo fijo); la versión cambia con cada subida, así
 * que se puede cachear para siempre. Si no, el archivo fijo de `public/`.
 *
 * Usarlo siempre con `<Image unoptimized>`: el logo del CRM puede ser SVG, y el
 * optimizador de Next no los procesa.
 */
export const lineaLogoSrc = (linea: Pick<Linea, 'slug' | 'logoVersion'>): string =>
  linea.logoVersion
    ? `/api/catalogo/logo/${linea.slug}/${linea.logoVersion}`
    : lineaLogoFijoSrc(linea.slug)
export const lineaDestacadaSrc = (slug: string): string => `/Productos/destacadas/${assetSlug(slug)}.png`

/**
 * Foto destacada de un producto puntual (una lámina específica, no la línea
 * entera) — archivo nombrado con su código Kristall en minúsculas, ej.
 * KLS05 → kls05.png. Todavía no todos los productos tienen la suya (hoy
 * cubre autos salvo PPF; arquitectura ninguno) — quien la usa debe caer a
 * lineaDestacadaSrc si esta pega un 404.
 */
export const productoDestacadaSrc = (p: Producto): string => `/Productos/destacadas/${p.codigo.toLowerCase()}.png`

