declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    fbq?: (...args: unknown[]) => void
  }
}

/**
 * Conversión de lead: `generate_lead` en GA4 y `Lead` (evento estándar) en el
 * pixel de Meta. Silencioso si alguno de los dos no está cargado.
 */
export function trackLead(source: string) {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { source })
  if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: source })
}

/**
 * Evento genérico: en GA4 con su nombre, y en Meta como evento personalizado
 * con el mismo nombre (sirve para armar audiencias). Silencioso si no cargaron.
 */
export function trackEvent(name: string, params: Record<string, string | number> = {}) {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') window.gtag('event', name, params)
  if (typeof window.fbq === 'function') window.fbq('trackCustom', name, params)
}
