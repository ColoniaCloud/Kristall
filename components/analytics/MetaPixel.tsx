'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef } from 'react'

/**
 * El ID del pixel es público (viaja en cada página), así que tiene un valor por
 * defecto para producción y no depende de cargar una env var en el VPS.
 * En desarrollo no se carga salvo que se defina NEXT_PUBLIC_META_PIXEL_ID, para
 * no ensuciar las audiencias con visitas locales.
 */
const PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID ||
  (process.env.NODE_ENV === 'production' ? '1475285284578241' : '')

function PageViewTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const primeraCarga = useRef(true)

  useEffect(() => {
    // El PageView inicial lo manda el snippet de init; este cubre las
    // navegaciones client-side entre rutas.
    if (primeraCarga.current) {
      primeraCarga.current = false
      return
    }
    if (typeof window.fbq === 'function') window.fbq('track', 'PageView')
  }, [pathname, searchParams])

  return null
}

/** Pixel de Meta: mismo alcance que GA4 (sitio público y /catalogo-propuesta). */
export default function MetaPixel() {
  if (!PIXEL_ID) return null
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${PIXEL_ID}');
          fbq('track', 'PageView');
        `}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: 'none' }}
          alt=""
          src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`}
        />
      </noscript>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  )
}
