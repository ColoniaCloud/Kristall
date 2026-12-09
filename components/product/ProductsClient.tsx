'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import ProductCard from '@/components/product/ProductCard'
import CategoryLineMarquee from '@/components/sections/CategoryLineMarquee'
import ExteriorComingSoon from '@/components/sections/ExteriorComingSoon'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { lineaLogoSrc, type Linea, type Producto } from '@/lib/catalogo'
import { useCatalogo } from '@/components/catalogo/CatalogoProvider'
import { useState } from 'react'

// El sitio público no está envuelto en .kf-app-theme (esa clase es solo del
// Panel de Cliente y Garantías), así que los tokens que usa Select por default
// (bg-popover, focus:bg-accent) no resuelven a ningún color ahí. Se pisan acá
// en vez de tocar components/ui/select.tsx, que sí funciona bien donde hay
// tema. El color/alto van por `style`, no por className: este navegador tiene
// prefers-color-scheme:dark, y como el proyecto nunca configuró el modo oscuro
// por clase, el `dark:bg-input/30` del trigger (con --input indefinido acá)
// termina ganándole a cualquier bg-* por clase — style inline no compite con
// eso, gana siempre.
const selectTrigger = 'flex-1 min-w-0 border-transparent text-sm font-medium data-placeholder:text-[#5C5C5C]'
const triggerStyle = { height: 40, backgroundColor: '#F2F2F0' }
// En mobile el desplegable ocupa casi todo el ancho de pantalla (más fácil de
// tocar con 17 líneas en la lista); en desktop, el ancho default de Radix
// (alineado al trigger) ya andaba bien y no se toca.
const selectContent = 'border border-white/10 w-[calc(100vw-2rem)] md:w-auto'
const contentStyle = { backgroundColor: '#0A0A0A', color: '#fff' }
const selectItem = 'focus:bg-white/15 focus:text-white'

export default function ProductsClient() {
  const t = useTranslations('products_page')
  const tp = useTranslations('products')
  const tm = useTranslations('product_modal')
  const [activeLinea, setActiveLinea] = useState('all')
  const [activeVLT, setActiveVLT] = useState('all')
  const [activeUV, setActiveUV] = useState('all')
  const { productos: PRODUCTOS, lineas: LINEAS, lineasPorNicho } = useCatalogo()

  // Valores reales presentes en el catálogo (orden ascendente)
  const VLT_VALUES = [...new Set(PRODUCTOS.map((p) => p.vlt).filter((v): v is number => v != null))].sort((a, b) => a - b)
  const UV_VALUES = [...new Set(PRODUCTOS.map((p) => p.uvr).filter((v): v is number => v != null))].sort((a, b) => a - b)

  // El ítem "all" se renderiza aparte, con el nombre del filtro como label
  // (ver JSX) en vez de "Todos" — estas listas arrancan directo en los valores reales.
  const VLT_OPTIONS = [
    ...VLT_VALUES.map((v) => ({ label: `${v}%`, value: String(v) })),
    { label: t('filter_sin_vlt'), value: 'none' },
  ]

  const UV_OPTIONS = [
    ...UV_VALUES.map((v) => ({ label: `${v}%`, value: String(v) })),
    { label: t('filter_sin_uv'), value: 'none' },
  ]

  const matchesFilters = (p: Producto) => {
    const lineaOk = activeLinea === 'all' || p.lineaSlug === activeLinea
    const vltOk = activeVLT === 'all' ? true : activeVLT === 'none' ? p.vlt == null : String(p.vlt) === activeVLT
    const uvOk = activeUV === 'all' ? true : activeUV === 'none' ? p.uvr == null : String(p.uvr) === activeUV
    return lineaOk && vltOk && uvOk
  }

  const clearFilters = () => {
    setActiveLinea('all')
    setActiveVLT('all')
    setActiveUV('all')
  }

  const lineTagline = (slug: string) => {
    const linea = LINEAS.find((l) => l.slug === slug)
    if (!linea) return ''
    const categoria = tm(`categoria_${linea.categoria}`)
    return linea.garantiaAnios ? `${categoria} · ${tm('warranty_years', { n: linea.garantiaAnios })}` : categoria
  }

  const hasActiveFilters = activeLinea !== 'all' || activeVLT !== 'all' || activeUV !== 'all'

  const sections = LINEAS
    .map((linea) => ({ linea, items: linea.productos.filter(matchesFilters) }))
    .filter((s) => s.items.length > 0)

  const totalFiltered = sections.reduce((sum, s) => sum + s.items.length, 0)

  const autosSections = sections.filter((s) => s.linea.nicho === 'autos')
  const arquitecturaSections = sections.filter((s) => s.linea.nicho === 'arquitectura')

  const renderSection = (linea: Linea, items: Producto[]) => (
    <section key={linea.slug}>
      {/* Header de sección */}
      <div className="mb-6 pb-6 border-b border-[#E4E4E2]">
        <div className="relative h-7 w-32 mb-3">
          <Image src={lineaLogoSrc(linea)} unoptimized alt={linea.nombre} fill className="object-contain object-left" sizes="128px" />
        </div>
        <p className="text-[13px] font-semibold text-[#0A0A0A] mb-2">{lineTagline(linea.slug)}</p>
        <p className="text-sm text-[#5C5C5C] max-w-[640px] leading-relaxed">{linea.descKey ? tp(linea.descKey) : null}</p>
      </div>
      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => (
          <ProductCard key={p.codigo} producto={p} />
        ))}
      </div>
    </section>
  )

  return (
    <>
    <div>
      {/* Barra de filtros — los 3 selects van siempre en una fila, en cualquier
          tamaño de pantalla. Sin caption aparte: el nombre del filtro (Línea/
          VLT/UV) es el primer ítem de cada lista, así que es lo que se ve por
          default en el trigger hasta que se elige un valor. */}
      <div className="bg-white border-b border-[#E4E4E2] sticky top-[56px] z-40">
        <div className="px-4 md:px-10 py-5 md:py-6 max-w-[1160px] mx-auto flex flex-col gap-3">
          <h2
            className="text-[15px] font-medium text-[#0A0A0A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Filtrar láminas
          </h2>
          <div className="flex flex-row gap-2 md:gap-3">
            <Select value={activeLinea} onValueChange={setActiveLinea}>
              <SelectTrigger className={selectTrigger} style={triggerStyle}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={selectContent} style={contentStyle}>
                <SelectItem className={selectItem} value="all">{t('filter_linea')}</SelectItem>
                {LINEAS.map((linea) => (
                  <SelectItem className={selectItem} key={linea.slug} value={linea.slug}>{linea.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={activeVLT} onValueChange={setActiveVLT}>
              <SelectTrigger className={selectTrigger} style={triggerStyle}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={selectContent} style={contentStyle}>
                <SelectItem className={selectItem} value="all">{t('filter_vlt')}</SelectItem>
                {VLT_OPTIONS.map((opt) => (
                  <SelectItem className={selectItem} key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={activeUV} onValueChange={setActiveUV}>
              <SelectTrigger className={selectTrigger} style={triggerStyle}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={selectContent} style={contentStyle}>
                <SelectItem className={selectItem} value="all">{t('filter_uv')}</SelectItem>
                {UV_OPTIONS.map((opt) => (
                  <SelectItem className={selectItem} key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] text-[#9A9A9A]">
              {totalFiltered === 1 ? t('filter_count_one') : t('filter_count_other', { count: totalFiltered })}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 text-xs text-[#9A9A9A] hover:text-[#0A0A0A] transition-colors"
              >
                <X size={12} />
                {t('filter_clear')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Secciones por línea */}
      <div className="px-4 md:px-10 py-8 md:py-12 max-w-[1160px] mx-auto">
        {sections.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center gap-4">
            <p className="text-sm text-[#9A9A9A]">{t('filter_empty')}</p>
            <button
              onClick={clearFilters}
              className="text-xs border border-[#E4E4E2] rounded-lg px-4 py-2 text-[#5C5C5C] hover:border-[#0A0A0A] hover:text-[#0A0A0A] transition-all"
            >
              {t('filter_clear')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-16">
            {autosSections.length > 0 && (
              <div>
                <CategoryLineMarquee label="Automotive" lineas={lineasPorNicho('autos')} />
                <div className="space-y-16 mt-8">
                  {autosSections.map(({ linea, items }) => renderSection(linea, items))}
                </div>
              </div>
            )}
            {arquitecturaSections.length > 0 && (
              <div>
                <CategoryLineMarquee label="Architectural" lineas={lineasPorNicho('arquitectura')} />
                <div className="space-y-16 mt-8">
                  {arquitecturaSections.map(({ linea, items }) => renderSection(linea, items))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    {arquitecturaSections.length > 0 && <ExteriorComingSoon />}
    </>
  )
}
