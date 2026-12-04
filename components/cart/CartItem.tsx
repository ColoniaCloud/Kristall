'use client'

import { Trash2 } from 'lucide-react'
import { useCart, type CartItem as CartItemType } from '@/lib/cart'
import { useCatalogo } from '@/components/catalogo/CatalogoProvider'
import { useTranslations } from 'next-intl'

export default function CartItem({ item }: { item: CartItemType }) {
  const { updateQuantity, removeItem } = useCart()
  const t = useTranslations('cart')

  const { getLinea } = useCatalogo()
  const linea = getLinea(item.lineaSlug)

  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-[#E4E4E2] last:border-0">
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-medium text-[#0A0A0A] truncate">{item.nombre}</div>
        <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#9A9A9A] mt-0.5">
          {linea?.nombre ?? item.lineaSlug.toUpperCase()}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => updateQuantity(item.codigo, item.quantity - 1)}
          className="w-6 h-6 border border-[#E4E4E2] rounded text-sm flex items-center justify-center hover:bg-[#F2F2F0] transition-colors"
        >
          −
        </button>
        <span className="text-[15px] font-medium text-[#0A0A0A] w-4 text-center tabular-nums">{item.quantity}</span>
        <button
          type="button"
          onClick={() => updateQuantity(item.codigo, item.quantity + 1)}
          className="w-6 h-6 border border-[#E4E4E2] rounded text-sm flex items-center justify-center hover:bg-[#F2F2F0] transition-colors"
        >
          +
        </button>
      </div>

      <button
        type="button"
        onClick={() => removeItem(item.codigo)}
        className="text-[#9A9A9A] hover:text-red-500 transition-colors ml-1"
        aria-label={t('remove')}
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}
