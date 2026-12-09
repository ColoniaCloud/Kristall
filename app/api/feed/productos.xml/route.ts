import esMessages from '@/i18n/messages/es.json'
import { getCatalogo } from '@/lib/catalogo-fuente'
import { precioPublicado, precioPublicoDe } from '@/lib/precios'
import { BASE, googleProductCategory, productDescription, productUrl, resolveProductImage } from '@/lib/seo'

/**
 * Feed de productos para Google Merchant Center y el catálogo de Meta (Commerce
 * Manager): RSS 2.0 con el espacio de nombres `g:` de Google, que Meta también
 * acepta como fuente programada. URL: https://kristallfilm.com/api/feed/productos.xml
 *
 * Sale del mismo catálogo que las fichas (el CRM), así que trae lo mismo que la
 * web: productos de marca Kristall con «Publicar en la web». Solo van los que
 * tienen precio publicado, porque los dos exigen `price`. El precio va en pesos, al
 * dólar del día (son los que cobra el sitio en Argentina); con una promoción
 * vigente, `price` es el de venta y `sale_price` el promocional.
 *
 * Kristall es marca propia y no tiene GTIN: se identifica por marca + MPN y se
 * declara `identifier_exists=no`, como pide Google para esos casos. Los valores de
 * disponibilidad van con espacio ("in stock"), la forma que aceptan los dos.
 */
export const dynamic = 'force-static'
export const revalidate = 300

const LOCALE = 'es'
const textos = esMessages.products as Record<string, string>

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

export async function GET() {
  const catalogo = await getCatalogo()
  const items = catalogo.lineas.flatMap((linea) =>
    linea.productos.flatMap((p) => {
      const precio = precioPublicoDe(p)
      if (!precio) return []
      const enFeed = (usd: number) => {
        const { monto, moneda } = precioPublicado(usd, catalogo.dolar)
        return `${monto} ${moneda}`
      }
      const nombre = catalogo.productoNombre(p)
      const lineaTexto = linea.descKey ? textos[linea.descKey] ?? '' : ''
      const campos: Array<[string, string]> = [
        ['g:id', p.codigo],
        ['title', `Lámina Kristall Film ${nombre}${precio.medida ? ` — rollo ${precio.medida}` : ''}`],
        ['description', productDescription(p, linea, lineaTexto)],
        ['link', productUrl(p, LOCALE)],
        ['g:image_link', `${BASE}${resolveProductImage(p)}`],
        ['g:availability', p.disponible ? 'in stock' : 'out of stock'],
        ['g:price', enFeed(precio.usdAntes ?? precio.usd)],
        ...(precio.usdAntes ? [['g:sale_price', enFeed(precio.usd)] as [string, string]] : []),
        ['g:condition', 'new'],
        ['g:brand', 'Kristall Film'],
        ['g:mpn', p.codigo],
        ['g:identifier_exists', 'no'],
        ['g:google_product_category', googleProductCategory(p).id],
        ['g:product_type', `${linea.nicho === 'autos' ? 'Automotriz' : 'Arquitectura'} > ${linea.nombre}`],
        ['g:custom_label_0', linea.nombre],
        ['g:custom_label_1', linea.categoria],
      ]
      return [`    <item>\n${campos.map(([k, v]) => `      <${k}>${xml(v)}</${k}>`).join('\n')}\n    </item>`]
    }),
  )

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Kristall Film — catálogo de láminas</title>
    <link>${BASE}/${LOCALE}/productos</link>
    <description>Láminas de control solar, seguridad y PPF de Kristall Film.</description>
${items.join('\n')}
  </channel>
</rss>
`
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
