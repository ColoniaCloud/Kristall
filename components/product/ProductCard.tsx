'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Link } from '@/i18n/routing'
import { useTranslations } from 'next-intl'
import AnimatedBorderCard from '@/components/common/AnimatedBorderCard'
import { productoSlug, productoDestacadaSrc, lineaDestacadaSrc, lineaLogoSrc, unidadEspesorTexto, type Producto } from '@/lib/catalogo'
import { useCatalogo } from '@/components/catalogo/CatalogoProvider'
import { precioPublicoDe, usdEnArs, formatearArs, formatearUsd } from '@/lib/precios'
import { useCart } from '@/lib/cart'
import { trackAddToCart } from '@/lib/analytics'
import { ShoppingCart } from 'lucide-react'

export interface ProductCardProps {
  producto: Producto
}

export default function ProductCard({ producto }: ProductCardProps) {
  const t = useTranslations('product_modal')
  const tc = useTranslations('cart')
  const addItem = useCart((s) => s.addItem)
  const [added, setAdded] = useState(false)
  // Todavía no todos los productos tienen su propia foto (ver
  // productoDestacadaSrc); si la del producto da 404, cae a la de línea.
  const [imgSrc, setImgSrc] = useState(() => productoDestacadaSrc(producto))

  const { getLinea, productoNombre, dolar } = useCatalogo()
  const linea = getLinea(producto.lineaSlug)
  const nombre = productoNombre(producto)
  const precio = precioPublicoDe(producto)
  // "Próximamente en stock" = el CRM no tiene stock de este producto.
  const enStock = producto.disponible

  const rows: [string, string][] = []
  if (producto.vlt != null) rows.push(['VLT', `${producto.vlt}%`])
  if (producto.ir != null) rows.push(['IR', `${producto.ir}%`])
  if (producto.uvr != null) rows.push(['UV', `${producto.uvr}%`])
  if (producto.espesor) rows.push([t('spec_thickness'), `${producto.espesor.valor} ${unidadEspesorTexto(producto.espesor.unidad, t('thickness_unit_micrones'))}`])
  rows.push([t('code_label'), producto.codigo])

  const handleAdd = () => {
    addItem({ codigo: producto.codigo, nombre, lineaSlug: producto.lineaSlug })
    trackAddToCart(producto.codigo)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <AnimatedBorderCard borderRadius={12} className="h-full">
      <div className="flex flex-col h-full bg-white rounded-xl overflow-hidden border-[0.5px] border-[#E4E4E2] shadow-[0_1px_3px_rgba(0,0,0,0.06),0_4px_12px_rgba(0,0,0,0.04)]">
        <Link href={`/productos/lineas/${producto.lineaSlug}/${productoSlug(producto)}`} className="flex flex-col flex-1">
          {/* Banner: foto + logo + categoría */}
          <div className="relative h-44 flex-shrink-0">
            <Image
              src={imgSrc}
              alt={nombre}
              fill
              className="object-cover object-center"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              onError={() => setImgSrc(lineaDestacadaSrc(producto.lineaSlug))}
            />
            {linea && (
              <span className="absolute top-3 right-3 text-[10px] uppercase tracking-wider bg-white/90 text-[#0A0A0A] rounded-full px-2.5 py-0.5 font-medium">
                {t(`categoria_${linea.categoria}`)}
              </span>
            )}
            {linea && (
              <div className="absolute bottom-3 left-4 w-24 h-9">
                <Image src={lineaLogoSrc(linea)} unoptimized alt={linea.nombre} fill className="object-contain object-left brightness-0 invert" sizes="96px" />
              </div>
            )}
          </div>

          {/* Cuerpo */}
          <div className="flex flex-col flex-1 p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="min-w-0">
                <p className="text-[16px] font-medium text-[#0A0A0A]" style={{ fontFamily: 'var(--font-display)' }}>{nombre}</p>
                {precio?.medida && (
                  <p className="mt-0.5 text-[13px] text-[#5C5C5C]">{t('price_roll', { medida: precio.medida })}</p>
                )}
                {!enStock && (
                  <span className="inline-block mt-1.5 text-[10px] uppercase tracking-wider text-[#9A9A9A] border border-[#E4E4E2] rounded-full px-2 py-0.5 whitespace-nowrap">
                    {t('coming_soon')}
                  </span>
                )}
              </div>
              {precio && (
                <div className="flex-shrink-0 text-right tabular-nums whitespace-nowrap">
                  {precio.usdAntes && (
                    <p className="text-[12px] leading-tight text-[#9A9A9A]">
                      <span className="sr-only">{t('price_before')} </span>
                      <s>{formatearUsd(precio.usdAntes)}</s>
                    </p>
                  )}
                  <p className="text-[16px] font-medium text-[#0A0A0A]">{formatearUsd(precio.usd)}</p>
                  {/* Sin cotización del día no hay pesos que mostrar. */}
                  {dolar && (
                    <p className="mt-0.5 text-[14px] text-[#5C5C5C]">{formatearArs(usdEnArs(precio.usd, dolar))}</p>
                  )}
                </div>
              )}
            </div>

            {/* Tabla de datos */}
            <div className="rounded-lg border border-[#E4E4E2] overflow-hidden mt-auto">
              {rows.map(([label, value], i) => (
                <div key={label} className={`grid grid-cols-[72px_1fr] text-[13px] ${i % 2 === 0 ? 'bg-[#F8F8F7]' : 'bg-white'}`}>
                  <span className="px-3 py-1.5 text-[#9A9A9A] border-r border-[#E4E4E2]">{label}</span>
                  <span className="px-3 py-1.5 text-[#0A0A0A] font-medium tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </Link>

        {/* Fuera del <Link>: un botón dentro de un <a> es HTML inválido y el click navegaría. */}
        <div className="px-4 pb-4">
          <button
            type="button"
            onClick={handleAdd}
            className="w-full flex items-center justify-center gap-1.5 btn-primary px-4 py-2.5 rounded-lg text-sm transition-colors"
          >
            {added ? (
              tc('added')
            ) : (
              <>
                <ShoppingCart size={14} />
                {tc('add_short')}
              </>
            )}
          </button>
        </div>
      </div>
    </AnimatedBorderCard>
  )
}
