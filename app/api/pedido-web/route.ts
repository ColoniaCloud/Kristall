import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { crearPedidoEnCrm } from '@/lib/crm/web-orders'
import { sendWebOrderNotification } from '@/lib/resend'
import { checkRateLimit, clientIp } from '@/lib/rate-limit'
import { superaUmbralDistribuidor } from '@/lib/whatsapp'

/**
 * Pedido armado en el checkout del carrito. Lo guarda como lead en el CRM
 * (etiqueta `kristall_web`) y le avisa al equipo por mail con todos los datos.
 *
 * No depende del CRM para responder: si está caído igual contesta `ok`, porque el
 * visitante ya está abriendo WhatsApp con su pedido y el mail deja constancia —
 * ahí se avisa que el lead hay que cargarlo a mano (`crm: false`).
 */
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  whatsapp: z
    .string()
    .trim()
    .max(50)
    .refine((v) => v.replace(/\D/g, '').length >= 8),
  address: z.string().trim().min(5).max(300),
  items: z
    .array(
      z.object({
        nombre: z.string().trim().min(1).max(200),
        codigo: z.string().trim().min(1).max(60),
        quantity: z.number().int().min(1).max(9999),
      }),
    )
    .min(1)
    .max(50),
  wantsDistributorCall: z.boolean().optional().default(false),
})

export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const rl = checkRateLimit(`pedido-web:${ip}`, 5, 10 * 60)
  if (!rl.ok) {
    return NextResponse.json({ error: 'Demasiadas solicitudes, esperá unos minutos' }, { status: 429 })
  }

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  }
  const d = parsed.data
  // La casilla solo vale si el pedido supera el umbral: el navegador no es de fiar.
  const wantsDistributorCall = d.wantsDistributorCall && superaUmbralDistribuidor(d.items)

  const crmSaved = await crearPedidoEnCrm({ ...d, wantsDistributorCall }, ip)

  try {
    await sendWebOrderNotification({ ...d, wantsDistributorCall, crmSaved })
  } catch (emailError) {
    console.error('[API/pedido-web] falló el aviso por mail', emailError)
  }

  return NextResponse.json({ ok: true, crm: crmSaved })
}
