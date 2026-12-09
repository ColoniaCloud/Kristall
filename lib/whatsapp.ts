/**
 * Número de ventas de Kristall Film y armado del pedido que se manda por
 * WhatsApp desde el checkout del carrito. El mensaje va siempre en español, sin
 * importar el idioma del sitio: lo lee el equipo comercial, no el visitante.
 */
import type { CartItem } from '@/lib/cart'

/** Solo dígitos, con código de país (wa.me no acepta "+", espacios ni guiones). */
export const WHATSAPP_VENTAS = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '5491160484312').replace(/\D/g, '')

/**
 * Desde cuántos rollos (estrictamente más de) se le ofrece al visitante que un
 * operador lo llame por precios de nivel distribuidor. El CRM vuelve a comprobar
 * la misma regla (`UMBRAL_DISTRIBUIDOR_ROLLOS` en src/lib/web-order-lead.ts): si
 * se cambia acá, hay que cambiarla allá.
 */
export const UMBRAL_DISTRIBUIDOR_ROLLOS = 10

type LineaPedido = Pick<CartItem, 'nombre' | 'codigo' | 'quantity'>

export function totalRollos(items: Pick<CartItem, 'quantity'>[]): number {
  return items.reduce((acc, i) => acc + i.quantity, 0)
}

export function superaUmbralDistribuidor(items: Pick<CartItem, 'quantity'>[]): boolean {
  return totalRollos(items) > UMBRAL_DISTRIBUIDOR_ROLLOS
}

export function armarMensajePedido(items: LineaPedido[], datos: { nombre: string; direccion: string }): string {
  const lineas = items.map((i) => `• ${i.nombre} (${i.codigo}) × ${i.quantity} ${i.quantity === 1 ? 'rollo' : 'rollos'}`)
  return [
    'Quiero realizar el siguiente pedido:',
    '',
    ...lineas,
    '',
    `Nombre: ${datos.nombre}`,
    `Dirección: ${datos.direccion}`,
  ].join('\n')
}

export function enlacePedidoWhatsApp(items: LineaPedido[], datos: { nombre: string; direccion: string }): string {
  return `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(armarMensajePedido(items, datos))}`
}
