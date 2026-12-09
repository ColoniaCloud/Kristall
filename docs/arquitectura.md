# Kristall Film — Architecture

## Rol del agente
Sos el desarrollador principal de Kristall Film. Este documento es tu fuente de verdad para el sitio de marca (home, catálogo, blog, contacto). Antes de escribir cualquier código, leé la sección relevante. No improvises decisiones de arquitectura — si algo no está acá, preguntá antes de asumir.

Este documento **no cubre** el Panel de Cliente (`/cliente/*`) ni las Garantías públicas (`/garantia/*`) — son superficies aparte que le piden datos en vivo al CRM externo (`crm-polarizados`). Su contrato está en `CLIENT_PORTAL_API.md` y `WARRANTY_API.md`, en la raíz de este repo. El `CLAUDE.md` en la raíz del monorepo (`POLARIZADOS/CLAUDE.md`, un nivel arriba de `kristall-web/`) explica cómo se relacionan los dos proyectos.

---

## Stack

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Framework | Next.js | 15 (App Router) |
| Lenguaje | TypeScript | 5.x estricto |
| Estilos | Tailwind CSS + CSS variables | 4.x |
| Componentes | shadcn/ui | latest |
| CMS / Admin | Payload CMS | 3.x |
| Base de datos | PostgreSQL via Neon | serverless |
| Auth | Payload Auth nativo | built-in |
| Storage | Cloudinary + next-cloudinary | latest |
| i18n | next-intl | 3.x |
| Email | Resend | latest |
| Forms | react-hook-form + zod | latest |
| Deploy | Vercel | — |

---

## Estructura de carpetas

```
kristall-web/
├── payload.config.ts
├── middleware.ts                  # HTTPS + redirects de slugs viejos + next-intl
├── data/
│   └── catalogo.json              # Respaldo del catálogo del CRM (scripts/sync-catalogo.mjs) — no editar a mano
├── scripts/
│   └── sync-catalogo.mjs          # CRM → data/catalogo.json, respaldo (corre en `prebuild`)
├── app/
│   ├── [locale]/                  # Routing por idioma (es/en/de)
│   │   ├── layout.tsx
│   │   ├── page.tsx               # Home
│   │   ├── productos/
│   │   │   ├── page.tsx           # Catálogo completo con filtros
│   │   │   ├── [nicho]/page.tsx   # /productos/autos · /productos/arquitectura
│   │   │   └── lineas/[linea]/
│   │   │       ├── page.tsx             # Detalle de línea (ej. /productos/lineas/kaiser)
│   │   │       └── [producto]/page.tsx  # Ficha de producto (ej. .../kaiser/kai70) — página real, no modal
│   │   ├── servicios/page.tsx
│   │   ├── nosotros/page.tsx
│   │   ├── blog/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/page.tsx
│   │   ├── carrito/                # Cotización — sin checkout, ver sección "Catálogo y carrito"
│   │   │   ├── page.tsx
│   │   │   └── CarritoClient.tsx
│   │   ├── concesionarias/, propuesta-aberturas/, punto-kristall/
│   │   └── contacto/page.tsx
│   ├── (client-portal)/cliente/**  # Fuera de alcance de este doc — ver CLIENT_PORTAL_API.md
│   ├── (warranty)/garantia/**      # Fuera de alcance de este doc — ver WARRANTY_API.md
│   ├── (payload)/
│   │   └── admin/[[...segments]]/page.tsx
│   ├── sitemap.ts · robots.ts
│   └── api/
│       ├── [...slug]/route.ts     # REST de Payload (lo usa el admin)
│       ├── leads/route.ts         # Contacto + consulta de producto + cotización de carrito
│       ├── portal/**              # Puente al CRM — ver CLIENT_PORTAL_API.md
│       └── garantia/**            # Puente al CRM — ver WARRANTY_API.md
├── components/
│   ├── layout/
│   │   ├── Header.tsx             # Incluye el ícono + contador del carrito
│   │   └── Footer.tsx
│   ├── sections/
│   │   ├── Hero.tsx, BrandStory.tsx, ProductsGrid.tsx, ServicesSection.tsx, StatsRow.tsx, ContactCTA.tsx
│   ├── product/
│   │   ├── ProductCard.tsx        # Tile del grid — recibe un Producto, linkea a su página de ficha
│   │   ├── ProductDetail.tsx      # Ficha técnica + AddToCartControl + consulta rápida (contenido de la página de producto, no un modal)
│   │   ├── ProductsClient.tsx     # Filtros de /productos (línea, VLT, UV)
│   │   └── CategoryCard.tsx       # Tile de línea (home y /productos/[nicho])
│   ├── cart/
│   │   ├── AddToCartControl.tsx   # Selector de cantidad (rollos) + agregar
│   │   ├── CartDrawer.tsx, CartItem.tsx, CheckoutModal.tsx
│   └── common/
├── payload/
│   └── collections/
│       ├── Products.ts    # SIN USO por el sitio público desde este refactor — ver nota abajo
│       ├── Articles.ts, Leads.ts, Orders.ts, Dealers.ts, Media.ts, Users.ts
├── i18n/
│   ├── routing.ts
│   └── messages/{es,en,de}.json
├── lib/
│   ├── catalogo.ts     # Tipos + construirCatalogo(); lo lee catalogo-fuente.ts del CRM
│   ├── cart.ts          # Store zustand del carrito de cotización (persist en localStorage)
│   ├── crm/api.ts       # Único punto de fetch al CRM externo (Panel Cliente + Garantías)
│   ├── resend.ts, rate-limit.ts, seo.ts, blog.ts, session.ts, utils.ts
├── types/
│   └── payload-types.ts # Generado por Payload — no editar a mano
└── docs/
    └── arquitectura.md  # Este archivo
```

---

## Design System

### Principio
La interfaz ES el argumento de venta. Cada decisión visual comunica precisión alemana. Sin ornamentos, sin gradientes, sin efectos dramáticos.

### Tokens CSS — globals.css

```css
:root {
  --bg: #F2F2F0;
  --surface: #FFFFFF;
  --text-primary: #0A0A0A;
  --text-secondary: #5C5C5C;
  --text-muted: #9A9A9A;
  --accent: #0A0A0A;
  --border: #E4E4E2;
  --border-strong: #C8C8C4;
  --shadow-card: 0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04);
  --shadow-hover: 0 4px 20px rgba(0,0,0,0.10);
  --de-black: #1A1A1A;
  --de-red: #EB3439;
  --de-gold: #FFDA2C;
  --r: 8px;
  --rl: 12px;
  --font-display: 'Clash Display', sans-serif;
  --font-body: 'DM Sans', sans-serif;
}
```

### Tipografía

| Uso | Fuente | Tamaño | Weight |
|-----|--------|--------|--------|
| Hero / Display | Clash Display | clamp(2.5rem, 5vw, 4.5rem) | 600 |
| Section headings | Clash Display | clamp(1.8rem, 3vw, 2.8rem) | 500 |
| Subheadings | DM Sans | 1.125rem | 500 |
| Body | DM Sans | 1rem | 400 |
| Labels / caps | DM Sans | 0.6875rem | 500 — uppercase tracking-widest |
| Small | DM Sans | 0.875rem | 400 |

### Componentes base

```tsx
// Card bento
className="bg-white border border-[#E4E4E2] border-[0.5px] rounded-xl
           shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)]
           transition-shadow duration-300"

// Botón primario
className="bg-[#0A0A0A] text-white px-6 py-3 rounded-lg text-sm
           font-medium tracking-wide hover:opacity-85 transition-opacity"

// Botón outline
className="border border-[#C8C8C4] border-[0.5px] text-[#0A0A0A] px-6 py-3
           rounded-lg text-sm font-medium hover:bg-[#0A0A0A] hover:text-white
           hover:border-[#0A0A0A] transition-all duration-200"

// Bento grid
className="grid grid-cols-12 gap-2 p-2"   // gap = 8px

// Label caps
className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#9A9A9A]"
```

### Reglas de diseño — NUNCA violar

- Sin gradientes de color
- Sin sombras dramáticas (solo las definidas en tokens)
- Sin bordes redondeados excesivos (máximo 12px en cards)
- Sin colores saturados fuera de los acentos alemanes
- El negro `#0A0A0A` es el único color de acento principal
- Los colores alemanes (rojo, dorado) son SOLO decorativos, nunca en botones CTA
- Fondo global siempre `#F2F2F0`, nunca blanco puro

---

## Rutas y páginas

### Routing i18n

```
/                              → redirect → /es
/es · /en · /de                → Home
/es/productos                  → Catálogo completo, con filtros por línea/VLT/UV
/es/productos/autos            → Landing del nicho "autos" (líneas de esa familia)
/es/productos/arquitectura     → Landing del nicho "arquitectura"
/es/productos/lineas/[linea]   → Detalle de línea, ej. /es/productos/lineas/kaiser
/es/productos/lineas/[linea]/[producto] → Ficha de producto, ej. .../kaiser/kai70 (slug = código en minúsculas)
/es/servicios                  → Servicios (Polarized App)
/es/nosotros                   → Nosotros
/es/blog · /es/blog/[slug]     → Blog
/es/carrito                    → Carrito de cotización (noindex — ver "Catálogo y carrito")
/es/contacto                   → Contacto
/admin                         → Payload CMS admin (sin locale)
/cliente/* · /garantia/*       → Fuera de este doc, ver CLIENT_PORTAL_API.md / WARRANTY_API.md
```

`/productos/categorias/*` (la URL vieja de línea, indexada antes de este refactor) ya no existe como
página: `middleware.ts` la redirige 301 a `/productos/lineas/*`, salvo `vitral` — esa línea se retiró
del catálogo y redirige a `/productos/arquitectura`.

### Middleware

`middleware.ts` resuelve, en este orden: forzado de HTTPS en producción → redirect del slug viejo de
`propuesta-aberturas` → redirect de `/productos/categorias/*` → si la ruta es `/cliente/*` o
`/garantia/*`, se saltea `next-intl` (son superficies de un solo idioma) → para todo lo demás, corre
`next-intl` normal. El código completo y actualizado está en `middleware.ts`, en la raíz del repo —
no lo dupliques acá, léelo directamente para no trabajar con una copia desactualizada.

---

## Catálogo y carrito de cotización

### El catálogo no vive en Payload

La colección `products` de Payload existe en el schema pero **el sitio público no la lee** — ningún
componente ni ruta hace `collection: 'products'`. Sigue teniendo **27 filas** de una carga vieja
(modelo pre-refactor: SKU, tier, variantes con precio) que nadie borró. Decisión tomada: se deja
como está, dormida — no vale el riesgo de tocarla. Payload corre con `push: true`, así que sacarla
del `payload.config.ts` sin respaldo antes se llevaría la tabla puesta; si en algún momento hace
falta liberar ese espacio, exportar primero.

El catálogo real sale del **CRM** (crm-polarizados), en vivo. Hasta diciembre 2026 salía de una planilla
de Google Sheets que se bajaba en cada build; la planilla quedó retirada.

```
CRM — ficha de cada producto (marca Kristall + «Publicar en kristallfilm.com»)
  → GET {CRM_BASE_URL}/api/public/catalog   (público, sin key; crm: src/lib/web-catalog.ts)
  → lib/catalogo-fuente.ts   getCatalogo(): fetch con revalidate 300 s + respaldo
  → lib/catalogo.ts          construirCatalogo(): líneas, nombres, índices (puro)
  → server: await getCatalogo()   ·   cliente: useCatalogo() (components/catalogo/CatalogoProvider)
```

- **Qué se publica** lo decide el CRM: productos de marca Kristall con el interruptor «Publicar en
  kristallfilm.com» prendido, con SKU (es el código y la URL de la ficha) y línea. La ficha técnica
  (línea, gama, tecnología, VLT, UVR, IR, espesor, garantía) se carga en la misma ficha del CRM.
- **Precio:** el «precio web» del CRM, que es final con IVA; si está vacío, el precio de venta del CRM
  (neto) más 21 %. El CRM hace la cuenta y manda el final. `lib/precios.ts` solo lo lee, con el
  interruptor general `PRECIOS_PUBLICADOS`.
- **Disponibilidad:** `disponible` = el CRM tiene stock. Sin stock la ficha dice «Próximamente en stock»
  y el JSON-LD / feed dicen `OutOfStock`.
- **Frescura:** las páginas de catálogo son ISR de 300 s (`revalidate = 300` y el fetch con el mismo
  valor). Un cambio en el CRM se ve en la web a los pocos minutos, sin deploy. Productos y líneas nuevos
  tienen página a pedido (`dynamicParams = true`); un slug inexistente da 404 en la page.
- **Respaldo:** si el CRM no responde, responde mal o manda el catálogo vacío, se usa
  `data/catalogo.json`. Lo refresca `scripts/sync-catalogo.mjs` en el `prebuild` (nunca corta el
  build). `CRM_MOCK=1` usa siempre el respaldo.

**Modelo:** cada producto del CRM es un `Producto` (código, línea, nicho, categoría, VLT/UVR/IR,
garantía, espesor, precio, disponible). `lib/catalogo.ts` los agrupa en `Linea`. Dos cosas son
editoriales, no vienen del CRM, y viven en `lib/catalogo.ts`:

- `DESC_KEY_BY_SLUG` — a qué clave de i18n (`products.cat_*_desc`) apunta la descripción de cada línea,
  y `ORDEN_LINEAS`, el orden en que se muestran.
- `ASSET_SLUG_OVERRIDES` — 4 líneas de nombre compuesto (`keram-x`, `kreflect-silver`, `kwhite-matte`,
  `kdecor-stripe`) cuyo archivo de imagen quedó con un nombre más corto que el slug.

Una línea nueva publicada desde el CRM aparece sin descripción (y al final de su nicho) hasta que se
le sume su `descKey`, su traducción y su foto. No rompe el sitio: un error de carga en el CRM no puede
tumbar la web.

**Google y Meta:** cada ficha emite un `Product` de schema.org (`lib/seo.ts`, `productJsonLd`) con
`offers`, MPN, categoría de la Google Product Taxonomy y garantía, más las etiquetas Open Graph
`product:*` que lee Meta. El feed `/api/feed/productos.xml` (RSS con `g:`) sirve para Merchant Center y
para el catálogo de Meta como fuente programada.

**Imágenes:** `lineaLogoSrc(slug)` y `lineaDestacadaSrc(slug)` arman la ruta desde el slug (o su
override). Los logos van en `public/Productos/logo-linea/{slug}.svg` (wordmark en negro sólido —
la UI le aplica `brightness-0 invert` para mostrarlo en blanco sobre foto), las fotos destacadas en
`public/Productos/destacadas/{slug}.png`. Si el archivo no existe todavía, `next/image` cae a un 404
silencioso — no rompe el build, pero conviene revisar visualmente después de subir assets nuevos.

### Carrito de cotización — no es un e-commerce

Los precios no se suman en el carrito (es un pedido, no una compra). `lib/cart.ts` es un store de zustand con `persist` en `localStorage`
(`skipHydration: true` + un `rehydrate()` manual en `Header.tsx`, para que el primer render en
cliente coincida con el del servidor y no dispare un warning de hidratación). El flujo: el usuario
suma productos con cantidad (en rollos) desde la ficha del producto (`ProductDetail.tsx` →
`AddToCartControl.tsx`) o desde las tarjetas del listado (`ProductCard.tsx`), ve el resumen en el
drawer del header (`CartDrawer.tsx`) o en `/carrito`, y toca **«Enviar pedido»**, que abre el checkout
(`CheckoutModal.tsx`): nombre, email, WhatsApp y dirección.

Al confirmar, el navegador (sin esperar la respuesta, para que el celular no bloquee el popup) dispara
`POST /api/pedido-web` y abre `wa.me` con el pedido escrito (`lib/whatsapp.ts`; el mensaje va siempre en
español). `/api/pedido-web` (rate limit 5 cada 10 min por IP):

1. Crea el lead en el **CRM** (`lib/crm/web-orders.ts` → `POST /api/public/web-orders`, con
   `CRM_PUBLIC_SITE_API_KEY`): contacto `LEAD` con la etiqueta `kristall_web` y el detalle del pedido en las
   notas. Si el email o el WhatsApp ya existen, **reutiliza esa ficha** (no duplica) y le agrega la etiqueta.
2. Si el pedido supera `UMBRAL_DISTRIBUIDOR_ROLLOS` (10) y el visitante marcó la casilla, el lead lleva
   además la etiqueta `kristall_web_distribuidor`. La regla se vuelve a comprobar en el CRM.
3. Manda un mail a `EMAIL_LEADS_TO` con todos los datos, diciendo si el CRM lo guardó o si hay que
   cargarlo a mano. **Si el CRM está caído el pedido no se frena**: sigue el WhatsApp y sigue el mail.

Este flujo ya no pasa por Payload: el formulario viejo de cotización (`QuoteModal` → `/api/leads`,
`source: 'cotizacion'`) se retiró. `/api/leads` sigue sirviendo a los demás formularios del sitio.

---

## i18n

```ts
// i18n/routing.ts
import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['es', 'en', 'de'],
  defaultLocale: 'es'
})
```

### Estructura de mensajes

Los namespaces reales viven en `i18n/messages/{es,en,de}.json` (deben tener exactamente las mismas
claves en los tres archivos — no hay fallback automático). Los relevantes para catálogo y carrito:

```json
{
  "products": {
    "nicho_autos": "", "nicho_autos_desc": "",
    "nicho_arquitectura": "", "nicho_arquitectura_desc": "",
    "cat_kaiser_desc": "", "cat_klass_desc": "", "...": "una _desc por línea, ver lib/catalogo.ts"
  },
  "product_modal": {
    "categoria_standard": "", "categoria_premium": "",
    "technology_label": "", "warranty_label": "", "warranty_years": "{n} años",
    "spec_thickness": "", "thickness_hint_ply": "", "thickness_hint_mil": "",
    "code_label": ""
  },
  "cart": {
    "title": "", "add_to_cart": "", "added": "", "quantity_rollos": "",
    "empty_title": "", "send_order": "",
    "checkout_title": "", "checkout_submit": "", "checkout_success_title": ""
  }
}
```

No inventes una clave nueva sin agregarla a los tres archivos: usarla sin definirla revienta con
`MISSING_MESSAGE` al generar esa página — pasó durante este mismo refactor (`products.nicho_autos_desc`
quedó en el namespace equivocado) y solo se vio corriendo `pnpm build` completo, no con `tsc`.

---

## Variables de entorno

La lista completa y actualizada vive en `.env.example`, en la raíz del repo — no la dupliques acá.
Grupos, a alto nivel: sitio público (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_ID`), Payload
(`PAYLOAD_SECRET`, `DATABASE_URI`), Cloudinary, Resend, y el puente al CRM externo
(`CRM_BASE_URL`, `CRM_WARRANTY_API_KEY`, `CRM_CLIENT_PORTAL_API_KEY`, `SESSION_SECRET`, `CRM_MOCK`) —
este último grupo se explica en `CLIENT_PORTAL_API.md` y `WARRANTY_API.md`. El catálogo usa
`CRM_BASE_URL` (default `https://crm.kristallfilm.com`) y no necesita key: su endpoint es público.

---

## Convenciones de código

```
Archivos de componentes  → PascalCase.tsx
Hooks                    → useCamelCase.ts
Utilidades               → camelCase.ts
Tipos / interfaces       → PascalCase en types/
Constantes               → UPPER_SNAKE_CASE

Imports siempre absolutos con alias @/:
  import { ProductCard } from '@/components/product/ProductCard'
  import { cn } from '@/lib/utils'

Función cn() para clases condicionales:
  import { clsx } from 'clsx'
  import { twMerge } from 'tailwind-merge'
  export function cn(...inputs) { return twMerge(clsx(inputs)) }

Estructura de componente:
  1. Types / interfaces
  2. Componente default export
  3. Hooks
  4. Derived state / memos
  5. Handlers
  6. Return JSX

Server Components por defecto.
'use client' solo cuando sea estrictamente necesario
(interactividad, hooks de estado, eventos del browser).
```

---

## Performance

- Imágenes: siempre `next/image` con Cloudinary loader
- Fonts: `next/font` — nunca `<link>` en HTML
- Páginas de marca (nosotros, servicios): `export const dynamic = 'force-static'`
- Productos y blog: `export const revalidate = 3600`
- Evitar 'use client' en layouts y páginas padre

---

## SEO

Cada página exporta `generateMetadata()`:

```ts
export async function generateMetadata({ params }): Promise<Metadata> {
  return {
    title: `${pageTitle} | Kristall Film`,
    description: pageDescription,
    openGraph: {
      title: `${pageTitle} | Kristall Film`,
      description: pageDescription,
      images: [ogImage],
      locale: params.locale,
    },
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL}/${params.locale}/${slug}`,
      languages: {
        'es': `/es/${slug}`,
        'en': `/en/${slug}`,
        'de': `/de/${slug}`,
      }
    }
  }
}
```