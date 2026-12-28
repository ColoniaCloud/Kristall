'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import NewInstallationDialog from './NewInstallationDialog'
import SendWarrantyEmailDialog from './SendWarrantyEmailDialog'
import type { CreatedInstallation } from '@/lib/client-portal/api'
import type { WorkshopStockRoll } from '@/lib/client-portal/workshop'

/**
 * El alta de una garantía y, a continuación, cómo mandársela al cliente.
 *
 * Tiene que quedar montado aunque el rollo se agote con esta garantía: al
 * refrescar, la tarjeta o la fila pueden cambiar de lugar.
 */
export default function GenerarGarantiaDialogos({
  roll,
  open,
  onOpenChange,
}: {
  /** El último rollo elegido; `null` antes del primero. */
  roll: WorkshopStockRoll | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [created, setCreated] = useState<CreatedInstallation | null>(null)
  // Mail y nombre ya cargados en el alta: el envío los trae prellenados.
  const [cliente, setCliente] = useState<{ email?: string; name?: string }>({})
  const [envioAbierto, setEnvioAbierto] = useState(false)

  const alCrear = (
    installation: CreatedInstallation,
    clienteCargado: { email?: string; name?: string }
  ) => {
    setCreated(installation)
    setCliente(clienteCargado)
    onOpenChange(false)
    setEnvioAbierto(true)
    router.refresh()
  }

  return (
    <>
      {roll && (
        <NewInstallationDialog
          // Lo tipeado para un rollo no tiene que aparecer en otro.
          key={roll.id}
          roll={roll}
          disponibleM2={roll.product.category === 'ARCHITECTURAL' ? roll.availableM2 : null}
          anchoM={roll.product.width != null ? Number(roll.product.width) : null}
          open={open}
          onOpenChange={onOpenChange}
          onCreated={alCrear}
        />
      )}

      {created && (
        <SendWarrantyEmailDialog
          // key: el formulario toma los valores iniciales al montarse.
          key={created.installationCode}
          defaultEmail={cliente.email}
          defaultName={cliente.name}
          open={envioAbierto}
          onOpenChange={setEnvioAbierto}
          installationCode={created.installationCode}
          activationToken={created.activationToken}
        />
      )}
    </>
  )
}
