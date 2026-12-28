'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Image from 'next/image'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { VEHICLE_TYPES } from '@/lib/vehicle-types'
import CamposObra, { OBRA_EN_BLANCO, obraParaEnviar, type ValoresObra } from './CamposObra'
import { formatM2 } from '@/lib/obra'
import type { StockRoll, CreatedInstallation } from '@/lib/client-portal/api'

/**
 * Los datos del trabajo, cargados por el instalador en el momento.
 *
 * El instalador tiene el auto adelante y al cliente al lado: es el único
 * momento en que la patente se lee bien y el mail se pregunta en voz alta. Si
 * no se carga acá, lo termina tipeando el cliente final desde el celular, y ahí
 * es donde aparecen las patentes con ceros que son o y los mails con un punto
 * de más — que después rompen el reclamo, porque el reclamo matchea por mail.
 *
 * Igual todo es opcional salvo el tipo de vehículo: un taller apurado tiene que
 * poder generar la garantía y seguir. Lo que falte lo completa el cliente.
 *
 * **Qué se pide depende de la lámina, no de una pregunta.** El rollo cuelga de
 * un producto que está clasificado como automotriz o arquitectónico desde que
 * existe, así que para un rollo de arquitectura este diálogo no muestra
 * siluetas de autos ni patente: muestra los datos de la obra — dirección,
 * superficie, vidrio, lado y uso (`CamposObra`). El CRM aplica la misma regla
 * del otro lado y descarta lo que no corresponda.
 */

const schema = z
  .object({
    clientName: z.string().trim().optional(),
    clientEmail: z.string().trim().email('Revisá el email').or(z.literal('')).optional(),
    // Segunda vez que se tipea el mail: un punto de más o una letra cambiada se
    // detecta acá, mientras el cliente sigue al lado, y no cuando el mail de la
    // garantía rebota.
    clientEmailConfirm: z.string().trim().optional(),
    clientPhone: z.string().trim().optional(),
    vehicleType: z.string().optional(),
    plate: z.string().trim().optional(),
    assetDescription: z.string().trim().optional(),
    m2Used: z.string().trim().optional(),
  })
  .refine(
    (d) => !d.clientEmail || d.clientEmail.toLowerCase() === (d.clientEmailConfirm ?? '').toLowerCase(),
    { message: 'Los emails no coinciden', path: ['clientEmailConfirm'] }
  )

type FormData = z.infer<typeof schema>

export default function NewInstallationDialog({
  roll,
  disponibleM2 = null,
  anchoM = null,
  open,
  onOpenChange,
  onCreated,
}: {
  roll: StockRoll
  /**
   * Arquitectura: m² disponibles en el rollo. Si viene (no null), el diálogo
   * pide los m² de material usados y no deja pasar más de esto.
   */
  disponibleM2?: number | null
  /**
   * Ancho del rollo en metros. Permite cargar el material en metros lineales:
   * se convierte a m² (lineales × ancho) antes de mandarlo, así el CRM y el
   * saldo del rollo siguen en m². Sin ancho, solo se ofrece m².
   */
  anchoM?: number | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * `cliente` son los datos de contacto recién cargados: el diálogo de envío los
   * usa para no volver a pedirlos.
   */
  onCreated: (installation: CreatedInstallation, cliente: { email?: string; name?: string }) => void
}) {
  const [status, setStatus] = useState<'idle' | 'loading'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { vehicleType: '' } })

  // PPF queda del lado de los autos: es otro producto, pero va sobre un auto y
  // tiene patente.
  const esArquitectura = roll.product.category === 'ARCHITECTURAL'
  const elegido = watch('vehicleType')
  // Los datos de obra van aparte del form: son controlados y los comparte el
  // alta de superficies de Mi Taller.
  const [obra, setObra] = useState<ValoresObra>(OBRA_EN_BLANCO)
  // En qué unidad carga el instalador el material. Lo que viaja es siempre m².
  const [unidad, setUnidad] = useState<'m2' | 'ml'>('m2')
  const puedeLineales = anchoM != null && anchoM > 0
  const cantidad = Number((watch('m2Used') ?? '').replace(',', '.'))
  const m2Equivalentes =
    unidad === 'ml' && puedeLineales && cantidad > 0 ? Math.round(cantidad * anchoM! * 100) / 100 : null

  const onSubmit = async (data: FormData) => {
    // El tipo de vehículo es obligatorio solo cuando la lámina va sobre un auto.
    // Se valida acá y no en el schema porque el schema no sabe de qué rollo se
    // trata, y hacerlo condicional adentro lo volvería ilegible.
    if (!esArquitectura && !data.vehicleType) {
      setErrorMsg('Elegí el tipo de vehículo')
      return
    }
    // Arquitectura se controla por m²: sin ellos no hay garantía. El CRM lo
    // vuelve a controlar contra el saldo real del rollo.
    const valor = Number((data.m2Used ?? '').replace(',', '.'))
    if (esArquitectura && !(valor > 0)) {
      setErrorMsg(
        unidad === 'ml'
          ? 'Indicá cuántos metros lineales de material usaste del rollo'
          : 'Indicá cuántos m² de material usaste del rollo'
      )
      return
    }
    // Metros lineales × ancho del rollo = m². El CRM recibe siempre m².
    const m2Used = unidad === 'ml' && puedeLineales ? Math.round(valor * anchoM! * 100) / 100 : valor
    if (esArquitectura && disponibleM2 != null && m2Used > disponibleM2 + 0.005) {
      setErrorMsg(`Al rollo le quedan ${formatM2(disponibleM2)} disponibles`)
      return
    }
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch(`/api/portal/rolls/${roll.fullRollCode}/installations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Los vacíos no se mandan: un string vacío guardado es peor que un
        // campo nulo, porque después no cae en ningún fallback.
        body: JSON.stringify({
          clientName: data.clientName || undefined,
          clientEmail: data.clientEmail || undefined,
          clientPhone: data.clientPhone || undefined,
          // Cada rubro manda lo suyo. El CRM igual descarta lo que no
          // corresponde mirando el producto del rollo, pero mandar basura para
          // que la filtren del otro lado es confiar en que nadie cambie esa
          // línea.
          vehicleType: esArquitectura ? undefined : data.vehicleType,
          plate: esArquitectura ? undefined : data.plate || undefined,
          assetDescription: esArquitectura ? data.assetDescription || undefined : undefined,
          ...(esArquitectura ? { ...obraParaEnviar(obra), m2Used } : {}),
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMsg(body.error ?? 'No pudimos generar la garantía')
        setStatus('idle')
        return
      }
      // El diálogo puede volver a abrirse sin desmontarse.
      setStatus('idle')
      reset()
      setObra(OBRA_EN_BLANCO)
      setUnidad('m2')
      onCreated(body as CreatedInstallation, {
        email: data.clientEmail || undefined,
        name: data.clientName || undefined,
      })
    } catch {
      setErrorMsg('Error de conexión. Intentá de nuevo.')
      setStatus('idle')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="crm-theme max-h-[90vh] gap-5 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Generar garantía</DialogTitle>
          <DialogDescription>
            Rollo {roll.fullRollCode} · {roll.product.name}. Cargá los datos del trabajo — el cliente los
            confirma después al activar la garantía.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          {esArquitectura ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="m2Used">Material usado del rollo *</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input id="m2Used" inputMode="decimal" placeholder={unidad === 'ml' ? '9' : '14'} className="w-32" {...register('m2Used')} />
                  {/* m² o metros lineales. Los lineales se convierten con el
                      ancho del rollo; sin ancho no hay cómo, y no se ofrecen. */}
                  <div role="radiogroup" aria-label="Unidad" className="flex gap-1">
                    {([
                      ['m2', 'm²'],
                      ['ml', 'Metros lineales'],
                    ] as const).map(([v, texto]) => {
                      const activo = unidad === v
                      const deshabilitado = v === 'ml' && !puedeLineales
                      return (
                        <button
                          key={v}
                          type="button"
                          role="radio"
                          aria-checked={activo}
                          disabled={deshabilitado}
                          title={deshabilitado ? 'El rollo no tiene ancho cargado' : undefined}
                          onClick={() => setUnidad(v)}
                          className={`rounded-lg border px-3 py-1.5 text-sm transition-colors disabled:opacity-50 ${
                            activo ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/50'
                          }`}
                        >
                          {texto}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Lo que cortaste del rollo, contando la merma — no la superficie pegada.
                  {unidad === 'ml' && puedeLineales && (
                    <>
                      {' '}Con el ancho del rollo ({anchoM!.toLocaleString('es-AR')} m)
                      {m2Equivalentes != null ? ` son ${formatM2(m2Equivalentes)}` : ''}.
                    </>
                  )}
                  {disponibleM2 != null &&
                    ` Quedan ${formatM2(disponibleM2)} disponibles${
                      unidad === 'ml' && puedeLineales
                        ? ` (${(Math.floor((disponibleM2 / anchoM!) * 100) / 100).toLocaleString('es-AR')} m lineales)`
                        : ''
                    }.`}
                </p>
              </div>
              <CamposObra valores={obra} cambiar={(campo, v) => setObra((o) => ({ ...o, [campo]: v }))} />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="assetDescription">¿Qué se laminó? (opcional)</Label>
                <Input
                  id="assetDescription"
                  placeholder="Ventanal del living y puerta balcón"
                  {...register('assetDescription')}
                />
              </div>
            </div>
          ) : (
          <div className="flex flex-col gap-2">
            <Label>Tipo de vehículo</Label>
            {/* Botones con el dibujo y no un <select> de texto: el instalador
                reconoce la silueta más rápido de lo que lee «Van / Minibús», y
                acá se elige con el cliente esperando. */}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {VEHICLE_TYPES.map((v) => {
                const activo = elegido === v.slug
                return (
                  <button
                    key={v.slug}
                    type="button"
                    onClick={() => setValue('vehicleType', v.slug, { shouldValidate: true })}
                    aria-pressed={activo}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center transition-colors ${
                      activo
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-sky-500/50 hover:bg-muted/50'
                    }`}
                  >
                    <Image
                      src={v.icon}
                      alt=""
                      width={44}
                      height={30}
                      className="h-8 w-auto object-contain"
                    />
                    <span className="text-[11px] leading-tight">{v.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {!esArquitectura && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="plate">Patente</Label>
                <Input id="plate" placeholder="AB 123 CD" className="uppercase" {...register('plate')} />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="clientName">Nombre del cliente</Label>
              <Input id="clientName" {...register('clientName')} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="clientEmail">Email</Label>
              <Input id="clientEmail" type="email" {...register('clientEmail')} />
              {errors.clientEmail && (
                <span className="text-sm text-destructive">{errors.clientEmail.message}</span>
              )}
              <p className="text-xs text-muted-foreground">
                Es a donde le llega la garantía, y con lo que después reclama.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="clientEmailConfirm">Repetir email</Label>
              {/* autoComplete off: que el navegador no lo rellene solo y la
                  confirmación deje de confirmar nada. */}
              <Input
                id="clientEmailConfirm"
                type="email"
                autoComplete="off"
                onPaste={(e) => e.preventDefault()}
                {...register('clientEmailConfirm')}
              />
              {errors.clientEmailConfirm && (
                <span className="text-sm text-destructive">{errors.clientEmailConfirm.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="clientPhone">WhatsApp</Label>
              <Input id="clientPhone" type="tel" placeholder="11 2345 6789" {...register('clientPhone')} />
            </div>
          </div>

          {errorMsg && <p className="text-sm text-destructive">{errorMsg}</p>}

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              disabled={status === 'loading'}
            >
              {status === 'loading' && <Loader2 className="size-4 animate-spin" />}
              Generar garantía
            </Button>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
