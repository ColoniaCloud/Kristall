'use client'

import { useTranslations } from 'next-intl'
import { useCatalogo } from '@/components/catalogo/CatalogoProvider'
import { useMoneda, type Moneda } from '@/lib/moneda'
import { formatearArs, formatearUsd, usdEnArs, type Precio } from '@/lib/precios'

/** Banderas en SVG y no en emoji: Windows no dibuja los emojis de banderas. */
function BanderaUsa() {
  return (
    <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" className="rounded-[2px]">
      <rect width="24" height="16" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((f) => (
        <rect key={f} y={(f * 16) / 13} width="24" height={16 / 13} fill="#B22234" />
      ))}
      <rect width="10.5" height={(16 / 13) * 7} fill="#3C3B6E" />
      {[1.6, 4.3, 7].flatMap((y) => [1.6, 4, 6.4, 8.8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.6" fill="#fff" />))}
    </svg>
  )
}

function BanderaArgentina() {
  return (
    <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" className="rounded-[2px]">
      <rect width="24" height="16" fill="#fff" />
      <rect width="24" height="5.33" fill="#74ACDF" />
      <rect y="10.67" width="24" height="5.33" fill="#74ACDF" />
      <circle cx="12" cy="8" r="1.8" fill="#F6B40E" />
    </svg>
  )
}

/** Elige en qué moneda se ve el precio. Arranca siempre en dólares. */
function SelectorMoneda() {
  const t = useTranslations('product_modal')
  const { moneda, setMoneda } = useMoneda()
  const opciones: { valor: Moneda; sigla: string; etiqueta: string; bandera: React.ReactNode }[] = [
    { valor: 'USD', sigla: 'USD', etiqueta: t('price_show_usd'), bandera: <BanderaUsa /> },
    { valor: 'ARS', sigla: 'ARS', etiqueta: t('price_show_ars'), bandera: <BanderaArgentina /> },
  ]
  return (
    <div role="group" aria-label={t('price_currency')} className="inline-flex gap-1 p-1 mb-3 rounded-full bg-[#EBEBE9]">
      {opciones.map(({ valor, sigla, etiqueta, bandera }) => {
        const activa = moneda === valor
        return (
          <button
            key={valor}
            type="button"
            aria-pressed={activa}
            aria-label={etiqueta}
            onClick={() => setMoneda(valor)}
            className={`inline-flex items-center gap-2 min-h-10 px-3.5 rounded-full text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A] ${
              activa ? 'bg-white text-[#0A0A0A] shadow-sm' : 'text-[#5C5C5C] hover:text-[#0A0A0A]'
            }`}
          >
            {bandera}
            {sigla}
          </button>
        )
      })}
    </div>
  )
}

/** Bloque de precio de la ficha: selector de moneda, precio y su equivalente en la otra. */
export default function ProductPrice({ precio }: { precio: Precio }) {
  const t = useTranslations('product_modal')
  const { dolar } = useCatalogo()
  const elegida = useMoneda((s) => s.moneda)
  // Sin cotización no hay pesos que mostrar: queda el dólar, sin selector.
  const moneda = dolar ? elegida : 'USD'
  const mostrar = (usd: number) => (moneda === 'ARS' && dolar ? formatearArs(usdEnArs(usd, dolar)) : formatearUsd(usd))

  return (
    <div className="mb-5">
      {dolar && <SelectorMoneda />}
      <p className="text-[12px] uppercase tracking-widest text-[#9A9A9A] mb-1">{t('price_label')}</p>
      {/* Los textos de abajo van en em: son la mitad del precio, sea cual sea su tamaño. */}
      <div className="text-[32px] leading-tight">
        <p className="font-medium text-[#0A0A0A] tabular-nums" style={{ fontFamily: 'var(--font-display)' }} aria-live="polite">
          {precio.usdAntes && (
            <>
              <span className="sr-only">{t('price_before')} </span>
              <s className="text-[0.6em] font-normal text-[#9A9A9A] mr-2">{mostrar(precio.usdAntes)}</s>
            </>
          )}
          {mostrar(precio.usd)}
        </p>
        {dolar && (
          <p className="text-[0.5em] leading-snug text-[#5C5C5C] mt-1.5">
            {moneda === 'USD'
              ? t.rich('price_in_ars', {
                  monto: formatearArs(usdEnArs(precio.usd, dolar)),
                  b: (texto) => <strong className="font-bold">{texto}</strong>,
                })
              : t('price_in_usd', { monto: formatearUsd(precio.usd) })}
          </p>
        )}
      </div>
      {precio.medida && <p className="text-sm text-[#5C5C5C] mt-2">{t('price_roll', { medida: precio.medida })}</p>}
      <p className="text-[11px] text-[#9A9A9A] leading-relaxed mt-1">{t('price_note')}</p>
    </div>
  )
}
