import { NextRequest, NextResponse } from 'next/server'
import { sendWhatsAppOrderNotification } from '@/lib/resend'
import { checkRateLimit, clientIp } from '@/lib/rate-limit'

const MAX_ITEMS = 50

/**
 * Aviso al equipo de que alguien abrió WhatsApp con un pedido armado en el
 * carrito. No guarda nada en Payload a propósito: un lead exige email (y su
 * `source` es un enum de Postgres que en producción no se sincroniza solo), y
 * acá el visitante todavía no dejó ningún dato — lo va a dejar en el chat.
 */
export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`pedido-whatsapp:${clientIp(req)}`, 10, 10 * 60)
  if (!rl.ok) {
    return NextResponse.json({ error: 'Demasiadas solicitudes' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const cartItems = Array.isArray(body?.cartItems)
      ? body.cartItems
          .filter((i: unknown): i is { productName: string } => typeof (i as { productName?: unknown })?.productName === 'string')
          .slice(0, MAX_ITEMS)
          .map((i: { productName: string; codigo?: unknown; quantity?: unknown }) => ({
            productName: i.productName.slice(0, 200),
            codigo: typeof i.codigo === 'string' ? i.codigo.slice(0, 60) : undefined,
            quantity: typeof i.quantity === 'number' && i.quantity > 0 ? Math.min(Math.floor(i.quantity), 9999) : 1,
          }))
      : []

    if (cartItems.length === 0) {
      return NextResponse.json({ error: 'cartItems es requerido' }, { status: 400 })
    }

    try {
      await sendWhatsAppOrderNotification({ cartItems })
    } catch (emailError) {
      console.error('[API/pedido-whatsapp] falló el aviso por mail', emailError)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[API/pedido-whatsapp]', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
