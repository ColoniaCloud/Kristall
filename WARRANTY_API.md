# API de Garantías — Documentación técnica para integración externa

Este documento describe, con el detalle suficiente para construir un sitio externo desde cero, el
sistema de garantías digitales del CRM (crm-polarizados). Está pensado para un **agente/LLM que va a
programar una página externa de registro (activación) y validación de garantías**, dirigida a:

- **Talleres instaladores**: activan la garantía en el momento de instalar el producto en el vehículo/obra del cliente.
- **Usuarios finales**: consultan el estado de su garantía y reportan reclamos.

El sitio externo **no es parte de este repositorio**. Se comunica con el CRM exclusivamente a través
de la API pública descrita en la sección 5. No se necesita (ni se debe) acceso directo a la base de
datos ni a rutas internas del CRM.

---

## 1. Modelo de dominio

El sistema traza un producto físico (una lámina/rollo de polarizado, PPF, etc.) desde que entra a
stock hasta que se instala y se le activa la garantía. Cuatro conceptos:

1. **Rollo (`WarrantyRoll`)** — código único (`fullRollCode`) generado automáticamente cuando un
   producto con garantía configurada entra a stock (orden de compra recibida, ajuste manual de
   stock, o alta de unidades). Ejemplo de código: `LOT-20260705-0001-R003`.
2. **Instalación (`WarrantyInstallation`)** — un "slot" de uso de ese rollo, identificado por un
   `activationToken` (string opaco de 64 caracteres hex, ej. `9f2c...`) y un `installationCode`
   legible (ej. `LOT-20260705-0001-R003-I1`). **Este es el identificador que usa el sitio externo**:
   el token va en la URL que recibe el cliente/taller (ej. `https://tu-sitio.com/garantia/<token>`).
3. **Activación** — el taller o el cliente final completa un formulario con los datos del vehículo/obra
   y del cliente; la instalación pasa de `PENDING` a `ACTIVE` y se calcula la fecha de vencimiento.
4. **Reclamo (`WarrantyClaim`)** — con la garantía `ACTIVE`, el cliente puede reportar un problema.
   Para evitar reclamos falsos, el reclamo exige repetir el email o DNI cargados en la activación.

### Cómo se genera el token (importante — leer antes de diseñar el flujo)

El sitio externo **no crea garantías nuevas** por sí mismo. Los tokens de activación se generan
automáticamente dentro del CRM **al confirmar la venta** (no al crearla): una venta nace `PENDING` y no
mueve stock ni asigna rollos hasta que alguien la confirma. Recién ahí se asigna el rollo (por orden de
prioridad: la unidad trazada concreta si el ítem vendido apunta a una, si no un rollo ya consignado en el
Punto de Reventa del propio comprador, y si no el `IN_STOCK` más antiguo por FIFO — ver `confirmSale` y
`linkRollToSaleItem`) y se crea la primera instalación en estado `PENDING` (`installationNumber = 1`) con
un `activationToken` recién generado.

Ese token es el que el vendedor le entrega al cliente/taller: se muestra dentro del CRM (en la ficha de
la venta y en la del cliente) y **se copia a mano**. No hay email/SMS automático ni generación de PDF/QR
en este momento; si el sitio externo necesita un QR, debe generarlo él mismo a partir de la URL
`https://tu-sitio.com/garantia/<token>`.

**Múltiples instalaciones por rollo:** cuando un Cliente (instalador/distribuidor, ej. Kristall) compra
un rollo grande y lo corta para varios vehículos, puede generar sus propios sub-códigos (instalación #2,
#3, etc., hasta `maxInstallations`) sin pasar por el CRM — ver la sección 4.8 de `CLIENT_PORTAL_API.md`.
Eso vive en la API de Portal de Clientes, no en esta, porque requiere saber a qué Cliente pertenece el
rollo (login del Cliente, sección 3 de `CLIENT_PORTAL_API.md`).

### Ciclo de vida (estados)

```
WarrantyRoll:          IN_STOCK → SOLD → IN_USE → (EXHAUSTED | VOIDED)
WarrantyInstallation:   PENDING → ACTIVE → (EXPIRED se calcula al vuelo) | VOIDED
WarrantyClaim:          OPEN → IN_REVIEW → (RESOLVED | REJECTED)
```

`EXPIRED` no es un estado que se escriba en la base: la API lo calcula en cada consulta comparando
`expiresAt` con la fecha actual. Es decir, una instalación puede tener `status: "ACTIVE"` en la base
pero la API igual va a devolver `status: "EXPIRED"` si ya venció.

---

## 2. Entidades y campos (referencia completa)

### `WarrantyInstallation` (lo que ve/edita el sitio externo)

| Campo | Tipo | Notas |
|---|---|---|
| `activationToken` | string | Identificador público, va en la URL. Único. Desde septiembre 2026 son 64 caracteres hex (32 bytes aleatorios); los emitidos antes son cuid de ~25 caracteres y siguen siendo válidos. Tratalo como opaco y no asumas largo fijo. |
| `installationCode` | string | Código legible, ej. `LOT-...-R003-I1`. Único, informativo. |
| `status` | enum `PENDING \| ACTIVE \| EXPIRED \| VOIDED` | `EXPIRED` es calculado, no persistido. |
| `assetType` | enum `VEHICLE \| WINDOW \| BUILDING \| OTHER` | Requerido para activar. |
| `assetDescription` | string \| null | Texto libre (ej. "Toyota Corolla 2022, patente AB123CD"). |
| `installerName` | string \| null | Nombre del taller/instalador. Opcional. |
| `clientName` | string \| null | Requerido para activar. |
| `clientEmail` | string \| null | Requerido para activar. Se usa luego para validar el reclamo. |
| `clientPhone` | string \| null | Opcional. |
| `clientDni` | string \| null | Opcional en la activación, pero si no se carga, el reclamo **solo** podrá validarse por email. |
| `installedAt` | datetime \| null | Fecha de instalación (opcional, si no se manda queda `null`). |
| `activatedAt` | datetime \| null | Se setea automáticamente al activar. |
| `expiresAt` | datetime \| null | Se calcula automáticamente: `activatedAt + installWarrantyMonths` (meses definidos por producto, default 12 si el producto no tiene configuración). |
| `notes` | string \| null | Notas internas opcionales. |
| `siteAddress` | string \| null | Arquitectura: dirección de la obra. **En la API pública sale recortada** (ver abajo). |
| `areaM2` | number \| null | Arquitectura: superficie cubierta, en m². |
| `paneCount` | int \| null | Arquitectura: cantidad de paños. |
| `glassType` | enum `SIMPLE \| DVH \| LAMINADO \| TEMPLADO \| OTRO` \| null | Arquitectura: sobre qué vidrio se puso la lámina. |
| `filmSide` | enum `INTERIOR \| EXTERIOR` \| null | Arquitectura: de qué lado del vidrio quedó. |
| `buildingUse` | enum `RESIDENTIAL \| COMMERCIAL` \| null | Arquitectura: uso del inmueble. |

### Datos de obra (láminas de arquitectura)

Los seis campos de arriba que dicen *Arquitectura* son lo que en un auto son el tipo de vehículo y la
patente. **Solo se guardan si el producto del rollo es `ARCHITECTURAL`**: en un rollo de auto o PPF
se descartan en silencio, igual que `vehicleType`/`plate` en uno de arquitectura. Los carga sobre todo
el taller (portal, sección 4.8 de `CLIENT_PORTAL_API.md`, y las órdenes de Mi Taller); el cliente
final solo puede completar la dirección al activar, y **nunca pisa lo que ya cargó el taller**.

**La dirección sale recortada de la API pública** (5.1 y 5.5): sin altura, piso, departamento ni
código postal — `"Av. Córdoba 1850, piso 4, CABA"` sale `"Av. Córdoba, CABA"`. Este endpoint se puede
leer desde cualquier navegador con el link, y el link se reenvía; para que la persona reconozca su
obra alcanza con la calle y la localidad. La dirección completa la ven el taller (portal), el CRM y el
certificado que se le manda por mail al titular.

### `AssetType` (enum — valores exactos, sensibles a mayúsculas)
```
VEHICLE   → Vehículo
WINDOW    → Ventana
BUILDING  → Inmueble
OTHER     → Otro
```

### `WarrantyClaim`

| Campo | Tipo | Notas |
|---|---|---|
| `status` | enum `OPEN \| IN_REVIEW \| RESOLVED \| REJECTED` | Se crea siempre en `OPEN`. |
| `description` | string | Requerido. |
| `reporterName` | string | Requerido. |
| `reporterEmail` | string | Requerido **o** `reporterDni`, ver validación de identidad abajo. |
| `reporterPhone` | string \| null | Opcional. |
| `channel` | string | Se fuerza a `"PUBLIC_API"` cuando el reclamo viene del sitio externo. |

### Validación de identidad al reclamar (regla de seguridad central)

El backend del CRM exige que **al menos uno** de estos coincida (case-insensitive para el email) con
lo cargado en la activación:

```
reporterEmail.toLowerCase() === installation.clientEmail.toLowerCase()
   OR
reporterDni === installation.clientDni
```

Si no coincide ninguno → `403 Forbidden`. Esto significa que el formulario de reclamo del sitio
externo **debe pedir el mismo email o DNI que se usó al activar**, no alcanza con el código de rollo
o instalación.

---

## 3. Autenticación de la API pública

- Header: `x-api-key: wapi_<48 caracteres hex>`.
- La key se genera **dentro del CRM** por un usuario `SUPERADMIN`, desde `/settings` → sección
  **"API Keys de Garantías"**.
  Se muestra **una sola vez** en el momento de creación — pedile la key al equipo del CRM, no hay forma
  de recuperarla después si se pierde (habría que revocar y generar una nueva).
- Cada key pertenece a un "partner" (ej. un taller o el propio sitio de activación) y se puede revocar
  individualmente sin afectar a otras integraciones.
- **La key nunca debe usarse desde el navegador.** El endpoint de lectura de estado (`GET /api/public/warranty/:token`)
  es el único que no requiere key y puede llamarse directo desde el cliente (frontend). Los endpoints de
  escritura (`activate`, `claims`) requieren key y por lo tanto **deben llamarse desde tu propio backend**,
  que actúa de intermediario entre tu frontend y el CRM. Ver ejemplo en la sección 7.
- Una key inválida, ausente o revocada devuelve `401 { "error": "API key inválida" }` en cualquier
  endpoint que la requiera.

---

## 4. CORS

**Solo `GET /api/public/warranty/:token` responde con headers CORS y soporta `OPTIONS`:**

```
Access-Control-Allow-Origin: <WARRANTY_PUBLIC_CORS_ORIGIN o "*" si no está configurado>
Access-Control-Allow-Methods: GET, OPTIONS
Access-Control-Allow-Headers: Content-Type
Vary: Origin
```

Es el único endpoint que se puede llamar directo desde el navegador: es de lectura, no lleva key y
devuelve la proyección pública. Si necesitás restringir el origen, pedile al equipo del CRM que
configure `WARRANTY_PUBLIC_CORS_ORIGIN` con el dominio exacto de tu sitio (por defecto permite
cualquiera).

**Los otros cuatro (`activate`, `set-password`, `login`, `claims`) ya no mandan headers CORS**
(cambio de septiembre 2026). Son server-to-server: se llaman desde tu backend, que es donde vive la
`x-api-key`, y ahí CORS no interviene. Antes respondían `Allow-Origin: *`, lo que permitía llamarlos
desde el navegador de cualquier sitio — en particular `login`, que era fuerza bruta distribuida
gratis contra el rate limit por IP de tu propio sitio. Si tu integración le pegaba a alguno de estos
desde el navegador, movela al backend.

---

## 5. Referencia completa de la API pública

Base URL: `https://<dominio-del-crm>` (a confirmar con el equipo — no hardcodear).

### 5.1 `GET /api/public/warranty/:token` — Consultar estado

- **Auth:** ninguna (no requiere `x-api-key`).
- **Uso:** pantalla previa a mostrar el formulario de activación, o pantalla de "validar garantía".
- **Importante — esto cambió.** Antes esta respuesta no incluía ningún dato personal. Ahora
  incluye **solo lo que precargó el taller** al generar la instalación: `clientEmail`, `vehicleType`
  y `plate` —o, en arquitectura, los datos de obra con la dirección **recortada**—. Salen para que la
  pantalla de activación pueda mostrarle al cliente una ficha con los datos del trabajo y que él los
  confirme en vez de tipearlos.
  Lo que el **cliente** carga después (`clientName`, `clientPhone`, `clientDni`) sigue sin salir
  nunca. Tenelo en cuenta: si el link se reenvía, el mail y la patente viajan con él.

**Response `200`:**
```json
{
  "installationCode": "LOT-20260705-0001-R003-I1",
  "status": "PENDING",
  "product": { "id": "cly...", "name": "KRYPTON 05", "brand": "Kristall" },
  "productCategory": "AUTOMOTIVE",
  "isActive": false,
  "daysRemaining": 0,
  "expiresAt": null,
  "assetType": "VEHICLE",
  "installer": { "name": "Polarizados del Sur", "logoPath": "/api/public/workshop/logo/a3f1…" },
  "vehicleType": "SUV",
  "plate": "AB123CD",
  "clientEmail": "cliente@ejemplo.com",
  "warrantyMonths": 60,
  "siteAddress": null,
  "areaM2": null,
  "paneCount": null,
  "glassType": null,
  "filmSide": null,
  "buildingUse": null
}
```
Una lámina de arquitectura con la obra precargada por el taller:
```json
{
  "installationCode": "LOT-20260801-0003-R002-I1",
  "status": "PENDING",
  "product": { "id": "cly...", "name": "SILVER 20 ARQ", "brand": "Kristall" },
  "productCategory": "ARCHITECTURAL",
  "isActive": false,
  "daysRemaining": 0,
  "expiresAt": null,
  "assetType": "BUILDING",
  "installer": { "name": "Polarizados del Sur", "logoPath": null },
  "vehicleType": null,
  "plate": null,
  "clientEmail": "cliente@ejemplo.com",
  "warrantyMonths": 120,
  "siteAddress": "Av. Córdoba, CABA",
  "areaM2": 18.5,
  "paneCount": 6,
  "glassType": "DVH",
  "filmSide": "INTERIOR",
  "buildingUse": "COMMERCIAL"
}
```
Cuando está activa:
```json
{
  "installationCode": "LOT-20260705-0001-R003-I1",
  "status": "ACTIVE",
  "product": { "id": "cly...", "name": "KRYPTON 05", "brand": "Kristall" },
  "productCategory": "ARCHITECTURAL",
  "isActive": true,
  "daysRemaining": 342,
  "expiresAt": "2027-07-05T00:00:00.000Z",
  "assetType": "VEHICLE",
  "installer": { "name": "Polarizados del Sur", "logoPath": "/api/public/workshop/logo/a3f1…" },
  "vehicleType": "SUV",
  "plate": "AB123CD",
  "clientEmail": "cliente@ejemplo.com",
  "warrantyMonths": 60
}

`vehicleType` es uno de los nueve slugs de la lista compartida (`SEDAN`, `HATCHBACK`, `SUV`,
`PICKUP`, `FURGON`, `VAN_MINIBUS`, `CAMION`, `COLECTIVO`, `EMBARCACION`) o `null`. Cada slug tiene su
icono en `public/iconos/vehiculos` de kristall-web — **si agregás uno, agregalo en los tres lados**
(CRM, kristall-web y polarizar), o el desplegable muestra un hueco o el endpoint rechaza la elección.

Pueden llegar slugs viejos en garantías anteriores a septiembre 2026: `CAMION_CHICO` y `CAMION_GRANDE`
se unificaron en `CAMION`, y `YATE_CHICO` / `YATE_GRANDE` en `EMBARCACION`. **Las filas viejas no se
reescribieron**, así que traducilos al mostrarlos (`lib/vehicle-types.ts` tiene el mapa) — si no, una
garantía de hace unos meses muestra el slug crudo.

**`productCategory`** es el rubro de la lámina: `AUTOMOTIVE`, `ARCHITECTURAL` o `PPF`. Sale de la
categoría del producto, que está cargada desde que el producto existe — **nadie la contesta**. Es lo
que te permite no pedirle la patente al dueño de una ventana: con `ARCHITECTURAL` no muestres el
vehículo ni la patente en la ficha, y ofrecé `WINDOW | BUILDING | OTHER` en el select de `assetType`.
`PPF` cuenta como automotriz: es otro producto, pero va sobre un auto y tiene patente.

`warrantyMonths` sirve estando `PENDING`, que es justo cuando `expiresAt` todavía es `null` y no hay
otra forma de decirle a la persona cuánto va a durar la garantía.

Los **datos de obra** (`siteAddress`, `areaM2`, `paneCount`, `glassType`, `filmSide`, `buildingUse`)
vienen siempre, en `null` fuera de arquitectura. `siteAddress` llega **recortada** — ver «Datos de
obra» en la sección 2. Si con `ARCHITECTURAL` viene `siteAddress: null`, pedile la dirección al
cliente en la activación (5.2); vidrio y lado no se los preguntes, los sabe el instalador.
```

#### El campo `installer`

Quién hizo la instalación, para poder firmar la garantía con las dos marcas: Kristall respalda, el
taller ejecutó. Es `null` si el rollo no está asociado a ninguna venta.

| Campo | Tipo | Nota |
|---|---|---|
| `name` | `string` | El `installerName` de la instalación si se cargó; si no, el nombre del taller, y si no, la razón social. Nunca viene vacío. |
| `logoPath` | `string \| null` | Ruta **relativa al CRM**, no a este sitio. `null` si el taller no cargó logo — en ese caso mostrá `name`. |

⚠️ `logoPath` hay que prefijarlo con `CRM_BASE_URL`, no con la base de kristallfilm.com. Es una imagen
que sirve el CRM (`GET /api/public/workshop/logo/:slug`, público, sin auth, cacheado 24 h).

De acá **no** salen datos del vendedor más allá de su marca comercial: no viene su `contactId`, ni su
email, ni su ubicación. El logo va por un slug aleatorio justamente para no poner el id interno del
taller en una URL que viaja en mails y en HTML público.

**Errores:**
- `404 { "error": "Garantía no encontrada" }` — el token no existe.
- `500 { "error": "Error al consultar la garantía" }`

```bash
curl https://tu-crm.com/api/public/warranty/TOKEN_AQUI
```

---

### 5.2 `POST /api/public/warranty/:token/activate` — Activar (registro)

- **Auth:** requiere `x-api-key`.
- **Uso:** este es el endpoint de "registro de garantía". Lo llama el taller (o el cliente final) al
  completar el formulario post-instalación.
- **Precondición:** la instalación debe existir y estar en `status: "PENDING"`. Si ya fue activada,
  devuelve `400` — **no es idempotente**, no se puede reactivar ni "editar" una activación ya hecha
  llamando de nuevo a este endpoint.

**Body (JSON):**
```json
{
  "assetType": "VEHICLE",
  "assetDescription": "Toyota Corolla 2022, patente AB123CD",
  "clientName": "Juan Pérez",
  "clientEmail": "juan@example.com",
  "clientPhone": "+5491112345678",
  "clientDni": "30111222",
  "installedAt": "2026-07-09T00:00:00.000Z",
  "installerName": "Taller Norte",
  "notes": "Instalación sin observaciones"
}
```

| Campo | Requerido | Tipo |
|---|---|---|
| `assetType` | **Sí** | `"VEHICLE" \| "WINDOW" \| "BUILDING" \| "OTHER"` |
| `clientName` | **Sí** | string |
| `clientEmail` | **Sí** | string |
| `clientPhone` | No | string |
| `clientDni` | No, pero recomendado (ver nota de reclamos) | string |
| `installedAt` | No | ISO date string; si se manda, se parsea con `new Date(...)` |
| `installerName` | No | string |
| `assetDescription` | No | string |
| `notes` | No | string |
| `siteAddress` | No | string, hasta 191. Solo arquitectura. |
| `areaM2` | No | número positivo. Solo arquitectura. |
| `paneCount` | No | entero positivo. Solo arquitectura. |
| `glassType` | No | `"SIMPLE" \| "DVH" \| "LAMINADO" \| "TEMPLADO" \| "OTRO"`. Solo arquitectura. |
| `filmSide` | No | `"INTERIOR" \| "EXTERIOR"`. Solo arquitectura. |
| `buildingUse` | No | `"RESIDENTIAL" \| "COMMERCIAL"`. Solo arquitectura. |

Los datos de obra se **descartan** si el producto no es de arquitectura, y **no pisan** lo que ya
precargó el taller: el cliente solo completa los que quedaron vacíos. En la práctica alcanza con
mandar `siteAddress` cuando 5.1 la devolvió en `null`.

⚠️ El backend **no valida** que `assetType` sea uno de los 4 valores permitidos antes de guardarlo —
si se manda un valor inválido, Prisma tira error y el endpoint responde `500` genérico (no un `400`
descriptivo). Validá el enum en tu propio formulario/backend antes de enviarlo.

**Response `200`:**
```json
{ "activated": true, "expiresAt": "2027-07-05T00:00:00.000Z" }
```

**Errores:**
- `401 { "error": "API key inválida" }`
- `404 { "error": "Garantía no encontrada" }`
- `400 { "error": "Esta garantía ya fue activada" }`
- `400 { "error": "assetType, clientName y clientEmail son requeridos" }`
- `400 { "error": "Datos de la obra inválidos" }` — algún dato de obra fuera de rango o de la lista.
- `500 { "error": "Error al activar la garantía" }`

```bash
curl -X POST https://tu-crm.com/api/public/warranty/TOKEN_AQUI/activate \
  -H "Content-Type: application/json" \
  -H "x-api-key: wapi_xxxxxxxxxxxxxxxx" \
  -d '{
    "assetType": "VEHICLE",
    "assetDescription": "Toyota Corolla 2022, patente AB123CD",
    "clientName": "Juan Pérez",
    "clientEmail": "juan@example.com",
    "clientPhone": "+5491112345678",
    "clientDni": "30111222",
    "installerName": "Taller Norte"
  }'
```

---

### 5.3 `POST /api/public/warranty/claims` — Crear reclamo

- **Auth:** requiere `x-api-key`.
- **Uso:** formulario de "reportar un problema", para el usuario final.
- **Precondición:** la instalación debe existir y estar `status: "ACTIVE"` (si venció o sigue `PENDING`,
  rechaza con `400`). Además debe pasar la validación de identidad (sección 2).
**Hay dos formas de identificar la garantía, y no son intercambiables:**

| Campo | Para quién | Qué exige además |
|---|---|---|
| `activationToken` | El usuario que tiene el link del mail | **Sí**: `reporterEmail` o `reporterDni` tienen que coincidir con los de la activación. Tener el link no alcanza para reclamar en nombre de otro — el mail se puede reenviar. |
| `installationCode` | El usuario que **ya inició sesión** con su código y contraseña (5.5) | **No** pide email ni DNI |

Que el camino por código no pida email ni DNI es deliberado: esa persona ya probó quién es con algo
que solo ella sabe, que es más fuerte que repetir un dato que figura en el mail. Vale el mismo modelo
de confianza que la API de Portal de Clientes: quien llama tiene la `x-api-key` —que vive solo en tu
servidor— y **se compromete a haber autenticado a esa persona**. Mandá el `installationCode` desde tu
backend, sacado de tu propia sesión, nunca uno que venga del navegador.

Existe desde septiembre de 2026. Antes, la contraseña de la garantía servía para mirar el estado y
nada más: para reclamar seguía haciendo falta el link largo, que es justo lo que uno no encuentra
cuando tiene un problema.

- A diferencia del endpoint de activación, acá `activationToken` va **en el body**, no en la URL.

**Body (JSON):**
```json
{
  "activationToken": "TOKEN_AQUI",
  "reporterName": "Juan Pérez",
  "reporterEmail": "juan@example.com",
  "reporterPhone": "+5491112345678",
  "reporterDni": "30111222",
  "description": "Se despegó una esquina de la lámina a los 3 meses"
}
```

| Campo | Requerido |
|---|---|
| `activationToken` | **Sí** |
| `reporterName` | **Sí** |
| `description` | **Sí** |
| `reporterEmail` **o** `reporterDni` | Al menos uno de los dos, **Sí** |
| `reporterPhone` | No |
| `issueType`, `affectedPanes`, `photos` | No — ver abajo |

**Tipo de problema, paños y fotos (desde octubre 2026).** Opcionales —un integrador viejo que no los
manda sigue funcionando—, pero conviene pedirlos siempre:

| Campo | Tipo | Notas |
|---|---|---|
| `issueType` | `"BURBUJAS" \| "DESPEGUE" \| "DECOLORACION" \| "ROTURA_VIDRIO" \| "OTRO"` | `ROTURA_VIDRIO` **solo en láminas de arquitectura**; en una de auto o PPF responde `400 { "error": "Ese tipo de problema no aplica a esta lámina" }`. |
| `affectedPanes` | entero positivo | Paños afectados. Solo arquitectura; en otro rubro se descarta. |
| `photos` | array de hasta **3** `{ "data": "<base64 sin data:>", "mimeType": "image/jpeg" \| "image/png" \| "image/webp" }` | Hasta 900 KB de base64 por foto: achicalas en el navegador antes de mandarlas. |

La **rotura del vidrio por estrés térmico está cubierta** por Kristall en láminas de arquitectura. Se
evalúa con el tipo de vidrio y el lado de la lámina registrados en la instalación (datos de obra,
sección 2), así que una foto de la rajadura entera ayuda. Un dato fuera de rango devuelve `400` con el
motivo en `error` (por ejemplo `"Hasta 3 fotos"` o `"La foto es muy pesada"`).

**Response `201`:**
```json
{ "id": "clz...", "status": "OPEN" }
```

**Errores:**
- `401 { "error": "API key inválida" }`
- `400 { "error": "activationToken, reporterName, description y (reporterEmail o reporterDni) son requeridos" }`
- `404 { "error": "Garantía no encontrada" }`
- `400 { "error": "Esta garantía no está activa" }`
- `403 { "error": "Los datos no coinciden con los de la activación" }` — email/DNI no matchean.
- `500 { "error": "Error al crear el reclamo" }`

```bash
curl -X POST https://tu-crm.com/api/public/warranty/claims \
  -H "Content-Type: application/json" \
  -H "x-api-key: wapi_xxxxxxxxxxxxxxxx" \
  -d '{
    "activationToken": "TOKEN_AQUI",
    "reporterName": "Juan Pérez",
    "reporterEmail": "juan@example.com",
    "description": "Se despegó una esquina de la lámina a los 3 meses"
  }'
```

---

### 5.4 `POST /api/public/warranty/:token/set-password` — Cuenta simple del Usuario (opcional)

- **Auth:** requiere `x-api-key`.
- **Uso:** después de activar, ofrecele al Usuario elegir una contraseña simple para no tener que
  guardar el link/token largo — puede volver más adelante solo con su `installationCode` (el código
  corto que ya se le muestra, ej. `LOT-...-R003-I1`) y esta contraseña.
- Conocer el `token` en la URL ya prueba que es el dueño de esa garantía — no hace falta ningún otro
  dato para setearla.

**Body:** `{ "password": "..." }` (mínimo **8** caracteres — eran 6 hasta septiembre 2026, el único
mínimo distinto del resto del sistema).

**Response `200`:** `{ "ok": true }`.

**Errores:** `401` (key inválida), `404` (token no encontrado), `400` (contraseña muy corta), y
`400` si la garantía no está vigente: `"Esta garantía todavía no fue activada"` (`PENDING`),
`"Esta garantía ya venció"` o `"Esta garantía no está activa"` (`VOIDED`). Antes no se miraba el
estado y se le podía poner contraseña a cualquier instalación.

Volver a llamarlo **pisa** la contraseña anterior sin pedir la vieja, y eso es a propósito: el
`activationToken` es la llave de esa garantía y la UI le dice al Usuario que guarde el link, así que
volver a entrar por el link es su único camino de recuperación.

```bash
curl -X POST https://tu-crm.com/api/public/warranty/TOKEN_AQUI/set-password \
  -H "Content-Type: application/json" \
  -H "x-api-key: wapi_xxxxxxxxxxxxxxxx" \
  -d '{ "password": "miClave123" }'
```

### 5.5 `POST /api/public/warranty/login` — Login simple del Usuario (opcional)

- **Auth:** requiere `x-api-key`.
- **Uso:** para que el Usuario vuelva a consultar su garantía sin el token largo, una vez que ya seteó
  su contraseña con el endpoint anterior.
- Rate limit propio: 5 intentos / 15 min por combinación de tu key + `installationCode`.

**Body:** `{ "installationCode": "LOT-...-R003-I1", "password": "..." }`.

**Response `200`:** mismo shape que `GET /api/public/warranty/:token` (sección 5.1) — sin PII, y con
la dirección de obra recortada igual que allá.

**Errores:**
- `401 { "error": "Credenciales inválidas" }` — código o contraseña incorrectos, o nunca seteó una
  contraseña (`set-password` nunca se llamó para esa instalación).
- `429` — demasiados intentos.

---

### 5.6 Tabla resumen de errores comunes

| Código | Cuándo aparece | Endpoints afectados |
|---|---|---|
| `400` | Falta un campo requerido / la garantía ya estaba activada / no está `ACTIVE` para reclamar / contraseña muy corta | activate, claims, set-password |
| `401` | API key ausente, inválida o revocada / credenciales de login incorrectas | activate, claims, set-password, login |
| `403` | Email/DNI del reclamo no coincide con los datos de activación | claims |
| `404` | El token no corresponde a ninguna instalación | activate, claims, set-password |
| `429` | Demasiados intentos de login | login |
| `500` | Error inesperado del servidor (incluye enums inválidos mal formados) | todos |

---

## 6. Flujo de UX sugerido (basado en las páginas equivalentes ya existentes dentro del CRM)

El CRM tenía páginas propias (`/garantia/[token]` y `/garantia/[token]/reclamo`) con su API interna
`/api/garantia/*`. Se retiraron en noviembre 2026: la única página de garantía es la de kristall-web, y el
CRM redirige (308) cualquier `/garantia/*` a `CLIENT_PORTAL_URL` conservando el token. El flujo es:

### Pantalla 1 — Landing del token (`/garantia/:token` en tu sitio)
1. Al cargar, hacé `GET /api/public/warranty/:token` (sin key, se puede llamar directo del frontend).
2. Si devuelve `404` → mostrar error "Garantía no encontrada" (token inválido o mal copiado).
3. Si `status === "PENDING"` → mostrar el **formulario de activación** (ver Pantalla 2).
4. Si `status` es `ACTIVE`, `EXPIRED` o `VOIDED` → mostrar una **tarjeta de estado de solo lectura**:
   - Badge de estado (Activa / Vencida / Anulada).
   - Días restantes si está activa (`daysRemaining`).
   - Producto (`product.name`, `product.brand`).
   - Si `isActive === true`, mostrar botón "Reportar un problema" → Pantalla 3.

### Pantalla 2 — Formulario de activación (registro)
Campos sugeridos, en este orden (siguiendo el formulario interno existente):
- `assetType` — select, **filtrado por `productCategory`**: con `ARCHITECTURAL`, Ventana / Inmueble /
  Otro; con `AUTOMOTIVE` o `PPF`, Vehículo / Otro. No porque esté prohibido elegir mal, sino porque
  una lista con la opción imposible adentro invita a elegirla. Si el taller ya precargó
  `vehicleType`, el rubro está resuelto y conviene no volver a preguntarlo: se muestra en la ficha.
- `assetDescription` — texto libre. En arquitectura ocupa el lugar que en automotriz ocupan el tipo de
  vehículo y la patente ("ventanal del living, 6 paños"), así que ahí conviene pedirlo con un rótulo
  propio en vez de dejarlo como "Descripción (opcional)".
- `clientName` * — requerido.
- `clientEmail` * — requerido.
- `clientPhone` — opcional.
- `clientDni` — opcional, pero **recomendá fuertemente cargarlo**: es lo único que le va a permitir al
  cliente reclamar después si no tiene o no recuerda el email exacto que usó.
- `installerName` — opcional (nombre del taller, útil si el que completa el formulario es el taller y no el cliente).

Validación de frontend mínima antes de enviar: `clientName` y `clientEmail` no vacíos, `assetType`
dentro del enum permitido. El submit va a tu backend, que agrega el header `x-api-key` y reenvía a
`POST /api/public/warranty/:token/activate`.

Al confirmar: mostrar mensaje de éxito con la fecha de vencimiento (`expiresAt` de la respuesta) y
**recomendar al usuario guardar el link/token** (lo va a necesitar para reclamar). No hay reenvío
automático de email de confirmación desde el CRM — si tu sitio quiere mandar un email de confirmación,
lo tenés que armar vos mismo con tu propio proveedor SMTP.

### Pantalla 3 — Formulario de reclamo (`/garantia/:token/reclamo` en tu sitio)
Campos:
- `reporterName` * — requerido.
- `reporterEmail` — "el mismo que usaste al activar".
- `reporterDni` — "el mismo que usaste al activar".
- `reporterPhone` — opcional.
- `description` * — requerido.

Validación de frontend: `reporterName`, `description` no vacíos, y **al menos uno** de
`reporterEmail`/`reporterDni` cargado — replicá el mensaje de error del CRM si preferís consistencia:
*"Completá tu nombre, la descripción y el email o DNI usados al activar la garantía"*.

Al confirmar con éxito: mensaje tipo "Reclamo enviado, nos vamos a poner en contacto a la brevedad."
El reclamo aparece automáticamente en el CRM interno (`/warranty-claims`) sin ningún paso adicional.

---

## 7. Ejemplo de implementación del backend intermediario (Node/Next.js)

La API key **nunca** debe llegar al navegador. Tu sitio necesita su propio backend (puede ser una
Next.js API route, un Express, un serverless function, etc.) que guarde la key en una variable de
entorno del servidor y haga de proxy hacia el CRM:

```ts
// Ejemplo: tu-sitio/app/api/garantia/[token]/activar/route.ts
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await request.json();

  const res = await fetch(`${process.env.CRM_BASE_URL}/api/public/warranty/${token}/activate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.CRM_WARRANTY_API_KEY!, // solo en el servidor
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  return Response.json(data, { status: res.status });
}
```

Lo mismo aplica para el endpoint de reclamos. El endpoint de **lectura de estado** (`GET`) es el único
que no necesita este intermediario — se puede llamar directo desde el navegador si CORS está permitido
para tu dominio.

---

## 8. Gaps y advertencias conocidas (leer antes de prometer funcionalidad)

- **No hay generación de PDF/QR ni envío automático de email/SMS** en el sistema actual. Si el sitio
  externo necesita entregarle al cliente un comprobante o un QR, hay que construirlo enteramente del
  lado del sitio externo (el QR puede apuntar simplemente a la URL `/garantia/<token>` de tu sitio).
- **Un token = una única instalación posible.** No hay forma de generar más de un slot de activación
  por rollo vía API (ver sección 1). Si el negocio vende rollos que se instalan en múltiples vehículos,
  esa funcionalidad no existe todavía del lado del CRM.
- **La activación no es editable ni reversible vía API pública.** Una vez `ACTIVE`, no hay endpoint
  público para corregir datos mal cargados (nombre, email, etc.) — eso solo se puede hacer manualmente
  dentro del CRM por un operador con acceso a la base, o no se puede hacer en absoluto salvo que se
  agregue un endpoint nuevo. Si el formulario de tu sitio es propenso a errores de tipeo, considerá una
  pantalla de confirmación antes del submit final.
- **Rate limiting:** desde septiembre 2026 el CRM limita `GET /api/public/warranty/:token` a 60
  consultas por minuto y por IP (`429`), y `POST .../login` a 5 intentos cada 15 minutos por
  `installationCode` — ahora normalizado a minúsculas, porque MySQL compara sin distinguir
  mayúsculas y cambiarle la caja al código abría una tanda nueva de intentos. `activate`,
  `set-password` y `claims` **no** tienen límite propio: si tu sitio expone esos formularios, poné tu
  propio rate-limiting/anti-bot (captcha, etc.) en tu backend antes de reenviar al CRM.
- **`assetType` inválido produce un 500, no un 400.** Validá el enum estrictamente en tu formulario
  antes de enviarlo (`VEHICLE`, `WINDOW`, `BUILDING`, `OTHER`, en mayúsculas exactas).
- El endpoint de estado (`GET .../:token`) **no devuelve** `clientName`/`clientEmail`/`clientDni` — si
  tu UI necesita mostrar "ya activada por Juan Pérez" o prellenar el formulario de reclamo con el
  nombre, no vas a poder obtenerlo de la API pública (es intencional, para no filtrar PII a cualquiera
  que tenga el link). Diseñá la pantalla de reclamo pidiéndole al usuario que vuelva a escribir sus
  datos, no asumas que podés prellenarlos.
- La key de API se identifica por nombre de partner y se puede revocar; si tu sitio empieza a recibir
  `401` de forma repentina, lo primero a chequear es si la key fue revocada desde
  `/settings` en el CRM (visible solo para rol `SUPERADMIN`).

---

## 9. Resumen rápido (cheat sheet)

```
Base:  https://<crm-domain>
Auth:  header x-api-key: wapi_... (solo en activate y claims; GET de estado es público)

GET   /api/public/warranty/:token              → estado (sin key)
POST  /api/public/warranty/:token/activate     → activar / "registrar" garantía (con key)
POST  /api/public/warranty/claims              → crear reclamo (con key, activationToken en el body)

AssetType:        VEHICLE | WINDOW | BUILDING | OTHER
InstallationStatus: PENDING | ACTIVE | EXPIRED | VOIDED   (EXPIRED es calculado, no persistido)
ClaimStatus:      OPEN | IN_REVIEW | RESOLVED | REJECTED

Reclamo válido solo si: reporterEmail == clientEmail (case-insensitive)  OR  reporterDni == clientDni
```
