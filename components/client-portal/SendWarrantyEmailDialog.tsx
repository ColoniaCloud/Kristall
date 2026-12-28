'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import CopyableCode from './CopyableCode'
import CopiarLinkGarantia from './CopiarLinkGarantia'
import { linkDeGarantia } from '@/lib/client-portal/link-garantia'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

const schema = z.object({
  to: z.string().email('Ingresá un email válido'),
  recipientName: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function SendWarrantyEmailDialog({
  open,
  onOpenChange,
  installationCode,
  activationToken,
  defaultEmail,
  defaultName,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  installationCode: string
  activationToken: string
  /** Lo que el instalador ya cargó al generar la instalación. */
  defaultEmail?: string
  defaultName?: string
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { to: defaultEmail ?? '', recipientName: defaultName ?? '' },
  })

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/portal/installations/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // El nombre del producto lo resuelve el servidor contra el CRM: nada del
        // contenido del mail sale de acá.
        body: JSON.stringify({
          to: data.to,
          recipientName: data.recipientName,
          installationCode,
          activationToken,
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setErrorMsg(body.error ?? 'Error al enviar el email')
        setStatus('error')
        return
      }
      toast.success('Email enviado')
      setStatus('idle')
      onOpenChange(false)
      reset()
    } catch {
      setErrorMsg('Error de conexión. Intentá de nuevo.')
      setStatus('error')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="crm-theme max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Garantía generada</DialogTitle>
          <DialogDescription>
            Compartile el link a tu cliente para que la active. También podés pasarle el código o
            mandársela por mail.
          </DialogDescription>
        </DialogHeader>

        <CopiarLinkGarantia
          url={linkDeGarantia(activationToken)}
          variant="default"
          className="h-11 w-full text-base font-semibold"
        />

        {/* El código va destacado a proposito: es lo que el instalador
            necesita de esta pantalla aunque no mande el mail. Antes vivía entre
            paréntesis dentro de una frase, que es el peor lugar para algo que
            se transcribe a mano. */}
        <CopyableCode value={installationCode} label="Código de garantía" />

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="to">Email del cliente</Label>
            <Input id="to" type="email" {...register('to')} placeholder="cliente@email.com" className="h-11" />
            {errors.to && <span className="text-sm text-destructive">{errors.to.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="recipientName">Nombre (opcional)</Label>
            <Input id="recipientName" className="h-11" {...register('recipientName')} />
          </div>

          {status === 'error' && <p className="text-sm text-destructive">{errorMsg}</p>}

          <Button type="submit" variant="outline" disabled={status === 'loading'} className="h-11 w-fit px-4">
            {status === 'loading' && <Loader2 className="size-4 animate-spin" />}
            Enviar por mail
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
