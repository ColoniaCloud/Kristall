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
 * Clic en un botón de WhatsApp: `whatsapp_click` en GA4 y `Contact` (evento
 * estándar) en Meta. No es un `Lead`: no sabemos si llegó a mandar el mensaje.
 */
export function trackContact(source: string) {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') window.gtag('event', 'whatsapp_click', { source })
  if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: source })
}

/** Producto sumado al carrito de cotización: `add_to_cart` en GA4 y `AddToCart` en Meta. */
export function trackAddToCart(codigo: string, quantity = 1) {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'add_to_cart', { items: [{ item_id: codigo, quantity }] })
  }
  if (typeof window.fbq === 'function') {
    window.fbq('track', 'AddToCart', {
      content_type: 'product',
      content_ids: [codigo],
      contents: [{ id: codigo, quantity }],
    })
  }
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
