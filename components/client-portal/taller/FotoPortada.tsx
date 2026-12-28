'use client'

import { useState } from 'react'

/** La foto de Kristall, para quien no subió la suya o si la suya no carga. */
const RESPALDO = '/turnera-demo/hero.webp'

export default function FotoPortada({ propia, className }: { propia: boolean; className?: string }) {
  const [fallo, setFallo] = useState(false)

  return (
    // `<img>` y no `next/image`: la foto propia sale de una ruta con sesión, y
    // el optimizador la pediría sin la cookie.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={propia && !fallo ? '/api/portal/workshop/hero' : RESPALDO}
      alt=""
      className={className}
      onError={() => setFallo(true)}
      // Si falló antes de hidratar, onError ya no se dispara.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFallo(true)
      }}
    />
  )
}
