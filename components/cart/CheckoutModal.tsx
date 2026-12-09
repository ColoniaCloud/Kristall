'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, CheckCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useCart } from '@/lib/cart'
import { useTranslations } from 'next-intl'
import { trackLead } from '@/lib/analytics'
import { enlacePedidoWhatsApp, superaUmbralDistribuidor, totalRollos } from '@/lib/whatsapp'

type FormData = {
  name: string
  email: string
  whatsapp: string
  address: string
  wantsDistributorCall?: boolean
}

interface CheckoutModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Checkout del carrito: pide los datos básicos, manda el pedido a /api/pedido-web
 * (que lo guarda como lead en el CRM) y abre WhatsApp con el pedido escrito.
 *
 * El pedido se manda SIN esperar la respuesta y WhatsApp se abre en el mismo
 * gesto del click: un `window.open` después de un `await` lo bloquean los
 * navegadores del celular como popup. Que el CRM falle no frena nada — el
 * servidor deja constancia por mail.
 */
export default function CheckoutModal({ open, onClose }: CheckoutModalProps) {
  const { items, clearCart } = useCart()
  const [status, setStatus] = useState<'idle' | 'success'>('idle')
  const [whatsappUrl, setWhatsappUrl] = useState('')
  const t = useTranslations('cart')
  const tc = useTranslations('contact')

  const formSchema = z.object({
    name: z.string().trim().min(2, tc('error_name')),
    email: z.string().trim().email(tc('error_email')),
    whatsapp: z.string().trim().refine((v) => v.replace(/\D/g, '').length >= 8, t('error_whatsapp')),
    address: z.string().trim().min(5, t('error_address')),
    wantsDistributorCall: z.boolean().optional(),
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormData>({ resolver: zodResolver(formSchema) })

  const total = totalRollos(items)
  const ofreceDistribuidor = superaUmbralDistribuidor(items)

  const onSubmit = (data: FormData) => {
    const wantsDistributorCall = ofreceDistribuidor && Boolean(data.wantsDistributorCall)
    const lineas = items.map((i) => ({ nombre: i.nombre, codigo: i.codigo, quantity: i.quantity }))

    fetch('/api/pedido-web', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        whatsapp: data.whatsapp,
        address: data.address,
        items: lineas,
        wantsDistributorCall,
      }),
    }).catch(() => {})

    const url = enlacePedidoWhatsApp(lineas, { nombre: data.name, direccion: data.address })
    window.open(url, '_blank', 'noopener,noreferrer')

    trackLead('pedido-web')
    setWhatsappUrl(url)
    setStatus('success')
    clearCart()
    reset()
  }

  const handleClose = () => {
    onClose()
    // Recién después de que el diálogo se cerró: si se resetea antes, parpadea el formulario.
    if (status === 'success') setTimeout(() => setStatus('idle'), 200)
  }

  const inputClass =
    'w-full border border-[#E4E4E2] rounded-lg px-3 py-2.5 text-[15px] bg-[#F2F2F0] outline-none focus:border-[#0A0A0A] transition-colors'

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-[480px] max-h-[92vh] overflow-y-auto p-6 bg-white">
        {status === 'success' ? (
          <div className="bg-[#F0FFF4] border border-green-200 rounded-xl p-6 text-center">
            <CheckCircle size={22} className="text-green-500 mx-auto mb-2" />
            <DialogTitle className="text-[16px] font-medium text-[#0A0A0A] mb-1">{t('checkout_success_title')}</DialogTitle>
            <DialogDescription className="text-sm text-[#5C5C5C] leading-relaxed mb-4">
              {t('checkout_success_body')}
            </DialogDescription>
            <div className="flex flex-col gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-lg bg-[#25D366] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1FB855]"
              >
                {t('checkout_open_whatsapp')}
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-lg border border-[#E4E4E2] bg-white px-6 py-3 text-sm text-[#0A0A0A] transition-colors hover:bg-[#F2F2F0]"
              >
                {t('checkout_close')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-base font-medium text-[#0A0A0A]" style={{ fontFamily: 'var(--font-display)' }}>
                {t('checkout_title')}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#5C5C5C] leading-relaxed">
                {t('checkout_subtitle')}
              </DialogDescription>
            </DialogHeader>

            {/* Resumen del pedido */}
            <div className="bg-[#F2F2F0] rounded-xl p-3 mb-2">
              {items.map((i) => (
                <div key={i.codigo} className="flex justify-between gap-3 text-xs py-1">
                  <span className="text-[#0A0A0A]">{i.nombre}</span>
                  <span className="text-[#9A9A9A] whitespace-nowrap">×{i.quantity}</span>
                </div>
              ))}
              <div className="mt-1 border-t border-[#E4E4E2] pt-2 text-xs font-medium text-[#0A0A0A]">
                {t('checkout_total', { count: total })}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="checkout-name" className="text-sm font-medium text-[#0A0A0A]">{tc('field_name')}</label>
                <input {...register('name')} id="checkout-name" type="text" autoComplete="name" placeholder={tc('field_name_placeholder')} className={inputClass} />
                {errors.name && <span className="text-sm text-red-500">{errors.name.message}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="checkout-email" className="text-sm font-medium text-[#0A0A0A]">{tc('field_email')}</label>
                <input {...register('email')} id="checkout-email" type="email" autoComplete="email" placeholder={tc('field_email_placeholder')} className={inputClass} />
                {errors.email && <span className="text-sm text-red-500">{errors.email.message}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="checkout-whatsapp" className="text-sm font-medium text-[#0A0A0A]">{t('field_whatsapp')}</label>
                <input {...register('whatsapp')} id="checkout-whatsapp" type="tel" autoComplete="tel" placeholder={t('field_whatsapp_placeholder')} className={inputClass} />
                {errors.whatsapp && <span className="text-sm text-red-500">{errors.whatsapp.message}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="checkout-address" className="text-sm font-medium text-[#0A0A0A]">{t('field_address')}</label>
                <input {...register('address')} id="checkout-address" type="text" autoComplete="street-address" placeholder={t('field_address_placeholder')} className={inputClass} />
                {errors.address && <span className="text-sm text-red-500">{errors.address.message}</span>}
              </div>

              {ofreceDistribuidor && (
                <label
                  htmlFor="checkout-distribuidor"
                  className="flex items-start gap-3 rounded-xl border border-[#E4E4E2] bg-[#F8F8F7] p-3 cursor-pointer"
                >
                  <input
                    {...register('wantsDistributorCall')}
                    id="checkout-distribuidor"
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 flex-shrink-0 accent-[#0A0A0A]"
                  />
                  <span className="text-xs leading-relaxed text-[#5C5C5C]">{t('distributor_notice')}</span>
                </label>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full btn-primary px-6 py-3 rounded-lg text-[15px] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    {t('checkout_submitting')}
                  </>
                ) : (
                  t('checkout_submit')
                )}
              </button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
