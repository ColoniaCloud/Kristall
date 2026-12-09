/**
 * Número de ventas de Kristall Film y armado del pedido que se manda por
 * WhatsApp desde el carrito. El mensaje va siempre en español, sin importar el
 * idioma del sitio: lo lee el equipo comercial, no el visitante.
 */
import type { CartItem } from '@/lib/cart'

/** Solo dígitos, con código de país (wa.me no acepta "+", espacios ni guiones). */
export const WHATSAPP_VENTAS = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '5491160484312').replace(/\D/g, '')

export function armarMensajePedido(items: Pick<CartItem, 'nombre' | 'codigo' | 'quantity'>[]): string {
  const lineas = items.map(
    (i) => `• ${i.nombre} (${i.codigo}) × ${i.quantity} ${i.quantity === 1 ? 'rollo' : 'rollos'}`,
  )
  return ['¡Hola! Quiero cotizar estos productos de Kristall Film:', '', ...lineas, '', '¡Gracias!'].join('\n')
}

export function enlacePedidoWhatsApp(items: Pick<CartItem, 'nombre' | 'codigo' | 'quantity'>[]): string {
  return `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(armarMensajePedido(items))}`
}
