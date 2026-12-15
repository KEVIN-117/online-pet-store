# ADR-0001: Estrategia de autenticación entre el client (Next.js) y el server (NestJS)

- **Estado:** Aprobado
- **Fecha:** 2026-12-15
- **Issue:** [ARQ-001](https://github.com/KEVIN-117/online-pet-store/issues/3)
- **Alcance:** `server/` (NestJS 12 + Prisma 8 + Bun), `client/` (Next.js 16 App Router en Vercel), `docs/api/openapi.yaml`

---

## 1. Contexto

PetShop se compone de dos aplicaciones desplegadas de forma independiente:

- **`client/`**: tienda en **Next.js 16 (App Router)** con Server Components por defecto y mutaciones mediante Server Actions (`useActionState`), desplegada en **Vercel**.
- **`server/`**: API REST en **NestJS 12** con **Prisma 8** sobre PostgreSQL y runtime **Bun**, desplegada en su propio contenedor/host (posiblemente en un dominio o subdominio distinto al de Vercel).

Antes de implementar el módulo de autenticación (`SRV-005`), el carrito (`SRV-006`) y las pantallas de ingreso/registro (`WEB-009`), necesitamos decidir el mecanismo oficial de autenticación entre `client/` y `server/`, respondiendo de forma explícita a cinco requisitos arquitectónicos:

1. **Seguridad:** mitigación de XSS, CSRF, robo/reuso de tokens y almacenamiento seguro de contraseñas.
2. **Carrito de invitado:** identificación anónima antes del login y fusión limpia al iniciar sesión o registrarse (`SRV-007`).
3. **Next.js 16 App Router:** compatibilidad nativa con Server Components (RSC) y Server Actions sin `useEffect` para fetch ni tokens en `localStorage`.
4. **Despliegue en dominios distintos:** Vercel (`*.vercel.app` o dominio frontend) comunicándose con una API NestJS en otro origen.
5. **Pruebas automatizadas:** simplicidad para tests unitarios, E2E con `supertest` (`@nestjs/testing`) y pruebas de cliente con Vitest / Playwright.

Además, el contrato [openapi.yaml](../api/openapi.yaml) (definido en `ARQ-002`) ya modela los endpoints `/api/v1/auth/{register,login,refresh,logout,me}` y los esquemas `BearerAuth`, `RefreshCookie`, `CartSessionHeader` y `CartSessionCookie`, los cuales deben quedar formalmente respaldados por este ADR.

---

## 2. Opciones evaluadas

### Opción A (Elegida): JWT (`accessToken` corto) + `refresh_token` rotatorio en cookie `httpOnly` + patrón BFF en Next.js 16

- El server NestJS emite:
  - Un **`accessToken` JWT** de corta duración (**15 minutos**), firmado con secreto de entorno (`JWT_SECRET` / `TOKEN_SECRET`), enviado en el cuerpo JSON de `POST /api/v1/auth/login`, `POST /api/v1/auth/register` y `POST /api/v1/auth/refresh`, y consumido por los endpoints protegidos mediante `Authorization: Bearer <token>`.
  - Un **`refresh_token` opaco de alta entropía** (duración **7 días**, rotado en cada `/auth/refresh`), entregado como cookie `httpOnly` (`Path=/api/v1/auth; HttpOnly; Secure; SameSite=Lax`) y persistido únicamente como **hash SHA-256** en PostgreSQL (tabla `RefreshToken`) para permitir revocación inmediata y detección de reuso.
- El client Next.js 16 actúa como **BFF (Backend-for-Frontend)** con nombres canónicos de cookies `first-party` en el origen de Next.js (`petshop_access` y `petshop_refresh`, diferenciadas de la cookie `refresh_token` emitida por NestJS):
  - Al autenticarse desde una Server Action (`client/`), Next.js recibe `accessToken` y la cookie `refresh_token` del server, y persiste ambos en cookies `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/` (`petshop_access` y `petshop_refresh`) en el propio dominio de Next.js (nunca en `localStorage` ni accesibles desde `document.cookie`).
  - Los Server Components (RSC) y Server Actions leen la cookie `petshop_access` del request vía `cookies()` de `next/headers` y la reenvían a NestJS como `Authorization: Bearer <accessToken>`.
  - **Regla de renovación sin mutar cookies en RSC:** en Next.js 16 los Server Components son de solo lectura respecto a cookies (`cookies().set()` lanza error en render). Por tanto:
    - Para **navegación SSR/RSC**, la renovación cuando `petshop_access` falta o expiró se realiza prioritariamente en **`proxy.ts`** (middleware de Next.js 16), que puede emitir `Set-Cookie` en la respuesta sin exponer un endpoint `GET` manipulable. Si excepcionalmente se usa un Route Handler dedicado (`GET /api/auth/refresh?next=<ruta>`), debe exigir `Sec-Fetch-Site: same-origin`, responder con `Cache-Control: no-store` y validar `next` rechazando `//`, `\`, caracteres de control y verificando `new URL(next, origin).origin === origin` (fallback a `/`) para prevenir Open Redirect y carreras por prefetch. **Nunca** se invoca `POST /api/v1/auth/refresh` durante el render de un RSC.
    - Para **Server Actions y Route Handlers**, el helper BFF sí puede capturar un `401`, invocar `POST /api/v1/auth/refresh` reenviando `Cookie: refresh_token=<valor de petshop_refresh>`, actualizar `petshop_access` y `petshop_refresh`, y reintentar la operación de forma transparente.
  - Al cerrar sesión desde una Server Action, el BFF invoca `POST /api/v1/auth/logout` reenviando **`Authorization: Bearer <accessToken>` y `Cookie: refresh_token=<valor de petshop_refresh>`** (si `petshop_access` ya expiró, refresca previamente con `/api/v1/auth/refresh` antes de llamar a `/logout`) y limpia siempre `petshop_access` y `petshop_refresh` en el dominio de Next.js.

### Opción B (Descartada): Cookie de sesión `httpOnly` opaca única (stateful) emitida directamente por NestJS

- NestJS crea una sesión en servidor (PostgreSQL o Redis) y envía una única cookie `sid` (`HttpOnly; Secure`) directamente al navegador.
- Cada petición del navegador o de Next.js reenvía la cookie `sid` y NestJS consulta el almacén de sesiones en cada request.

---

## 3. Comparativa técnica (5 ejes)

| Eje de evaluación | Opción A: JWT corto + Refresh `httpOnly` rotatorio + BFF Next.js (Elegida) | Opción B: Cookie de sesión opaca stateful directa (Descartada) |
| --- | --- | --- |
| **1. Seguridad (XSS, CSRF, revocación)** | **Alta.** El navegador nunca expone tokens a JS (`localStorage` prohibido → mitiga XSS). Las cookies viven `first-party` en Next.js con `SameSite=Lax` + validación de `Origin` (mitiga CSRF). La tabla `RefreshToken` (hash SHA-256) permite revocar sesiones en logout y detectar reuso de tokens rotados. | **Alta en mismo dominio, frágil en cross-site.** Requiere `SameSite=None; Secure` si client y server están en dominios distintos, ampliando la superficie CSRF y obligando a emitir/validar tokens anti-CSRF explícitos en cada mutación. |
| **2. Carrito de invitado** | **Desacoplado y limpio.** El carrito de invitado usa un identificador opaco (`X-Cart-Session` o cookie `cart_session`) totalmente independiente de JWT. En `login`/`register`, el header/cookie se envía una vez para fusionar el carrito (`SRV-007`) y se descarta. | **Más acoplado.** Mezcla sesiones anónimas en el mismo almacén de sesiones autenticadas (riesgo de crecimiento descontrolado de sesiones por bots/crawlers y necesidad de regeneración obligatoria de `sid` contra session fixation). |
| **3. Server Components y Server Actions (Next.js 16)** | **Integración nativa.** RSC y Server Actions leen cookies `first-party` con `cookies()` y llaman a NestJS con `Authorization: Bearer <token>`. No depende de propagar `Set-Cookie` cross-domain entre navegador y API. | **Fricción en SSR/RSC.** Los Server Components no pueden reenviar automáticamente cookies `Set-Cookie` al navegador cuando la API rota el `sid`; exige igualmente una capa proxy/BFF para no perder sincronización. |
| **4. Despliegue en dominios distintos (Vercel + API externa)** | **Sin bloqueo de cookies de terceros.** Al mantener las cookies `httpOnly` en el dominio de Vercel (first-party) y hablar servidor-a-servidor con NestJS usando `Bearer`, evita ITP de Safari, Enhanced Tracking Protection de Firefox y restricciones third-party de Chrome. | **Bloqueada por políticas third-party.** Cookies emitidas por `api.ejemplo.com` hacia `tienda.vercel.app` requieren `SameSite=None`, `CORS` con `credentials: true` estricto y son bloqueadas por defecto en Safari/ITP y navegadores móviles. |
| **5. Pruebas automatizadas (Jest/supertest, Vitest, Playwright)** | **Directa y determinista.** En E2E (`supertest`) basta pasar `Authorization: Bearer <jwt>` (o probar el flujo `/login` → `/refresh` → `/logout`). No requiere montar Redis ni stores de sesión HTTP para validar guards y roles. | **Más compleja.** Cada test E2E necesita gestionar jar de cookies, CSRF tokens y limpieza del store de sesiones entre casos. |

---

## 4. Decisión

Adoptamos la **Opción A: JWT (`accessToken` de corta duración) + `refresh_token` rotatorio en cookie `httpOnly`**, gestionados desde el lado servidor de **Next.js 16 (patrón BFF)**, con las siguientes reglas obligatorias:

### 4.1. Tokens, expiración y rotación
- **`accessToken` (JWT):**
  - Duración: **15 minutos** (`expiresIn: '15m'`).
  - Claims mínimos: `sub` (ID del usuario), `permVersion` (versión de permisos al momento de emisión), `iat`, `exp`. **No** se embeben `roles` ni `permissions` en el JWT para evitar crecimiento del header y evitar que código o logs lean roles obsoletos tras cambios en caliente desde la UI. No incluir PII sensible (ni contraseña, ni dirección, ni teléfono).
  - Transmisión hacia NestJS: header `Authorization: Bearer <accessToken>`.
- **`refresh_token` (opaco, 256 bits de entropía):**
  - Duración: **7 días**.
  - Almacenamiento en DB (`RefreshToken`): se guarda **únicamente el hash SHA-256** del token, junto con `userId`, `expiresAt`, `revokedAt` y `familyId` (para detectar reuso).
  - Rotación obligatoria en `POST /api/v1/auth/refresh`: el token anterior se marca como revocado y se emite uno nuevo en la misma familia. Si se presenta un `refresh_token` ya revocado, se revoca toda la familia de sesión del usuario y se responde `401`.
  - Cookie emitida por NestJS: `refresh_token=<valor>; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=604800` (`Secure` desactivable únicamente en desarrollo HTTP local).

### 4.2. Hashing de contraseñas: Argon2 (`argon2id`)
- **Algoritmo obligatorio:** **Argon2id** (descartando `bcrypt`, `scrypt` y hashes rápidos).
- **Implementación obligatoria en `server/`:** usar un paquete npm compatible tanto con **Bun** como con **Node.js** (`argon2` o `@node-rs/argon2`) configurado en modo `argon2id` con parámetros OWASP recomendados (memoria ≥ 19 MiB, iteraciones ≥ 2, paralelismo 1). Se descarta `Bun.password.hash` porque los tests de `server/` (`bun run test` / `bun run test:e2e`) se ejecutan bajo Jest sobre Node.js, donde `Bun` no está definido.
- Nunca se loguean contraseñas en texto plano ni hashes; los logs de intentos fallidos registran IP/timestamp y un identificador enmascarado del correo, nunca el correo completo ni la contraseña.

### 4.3. Autorización: RBAC dinámico, extensible por permisos y control total de UI

Siguiendo las prácticas de diseño de sistemas de permisos modernos (enfoque *permission-first*, separación de capas UI/datos y gestión sin redeploys), el control de acceso de PetShop se basa en **RBAC dinámico orientado a permisos atómicos** con alcance por registro (*ownership*):

#### Principios obligatorios
1. **Permission-First (nunca hardcodear roles en el código):** ni el backend (`@RequirePermissions(...)`) ni el frontend (`can('orders:read:all')`) comprueban nombres de roles fijos (`if (role === 'admin')`). Todo chequeo evalúa **claves de permiso atómicas**. Así, crear un rol nuevo desde la UI (p. ej. `marketing_manager` o `warehouse_operator`) y asignarle permisos existentes funciona **de inmediato sin redeploy**.
2. **Control total y visibilidad cero sin permiso (UI + Server):**
   - **En el client (Next.js 16):** cada sección, ruta, ítem de navegación, pestaña y botón de acción declara el permiso requerido. Si el usuario no posee el permiso efectivo (devuelto por `GET /api/v1/auth/me`), **no se renderiza absolutamente nada** de esa sección, menú ni acción (las rutas protegidas responden `notFound()` / sin acceso sin filtrar la existencia del módulo).
   - **En el server (NestJS 12 — fuente única de verdad):** ocultar elementos en UI mejora la UX y reduce superficie, pero **todo endpoint valida independientemente** con `JwtAuthGuard` + `PermissionsGuard` + validación de alcance (`own` vs. `all`). Sin sesión → `401`; sin permiso o fuera de alcance → `403` (o `404` cuando no deba revelarse existencia).
3. **Menor privilegio (PoLP) y prevención de escalación:**
   - El registro público (`POST /api/v1/auth/register`) asigna siempre el rol base `customer` en el servidor, ignorando o rechazando cualquier campo `role`/`roles` enviado por el cliente.
   - **Anti-escalación en `users:assign_roles` y `roles:manage`:** un usuario con `users:assign_roles` solo puede asignar o revocar roles cuyos permisos efectivos sean un **subconjunto estricto o igual** a los suyos propios, y **nunca** puede asignar ni revocar `super_admin` salvo que el propio actor posea el rol `super_admin`. Del mismo modo, un usuario con `roles:manage` no puede añadir a un rol permisos que él mismo no posee.
   - **Protección de roles de sistema (`isSystem = true`):** los roles de sistema (`customer`, `super_admin`) no pueden eliminarse, **ni desactivarse (`active = false`)**, ni vaciarse de sus permisos críticos base desde la UI; ningún administrador puede revocar su propio último rol con permiso `roles:manage`.

#### Modelo de datos RBAC (5 tablas en PostgreSQL / Prisma 8)
- **`User`**: identidad del usuario + `permissionVersion` (entero incremental para invalidación inmediata ante cambios de rol).
- **`Role`**: `id`, `slug` (único), `name`, `description`, `isSystem` (boolean), `active` (boolean).
- **`Permission`**: `id`, `key` (único, formato `<modulo>:<accion>` o `<modulo>:<accion>:<alcance>`), `module`, `action`, `scope` (`own` | `all` | `ui`), `description`.
- **`UserRole`** (N:M): un usuario puede tener uno o más roles; sus permisos efectivos son la **unión** de los permisos de todos sus roles activos.
- **`RolePermission`** (N:M): matriz editable 100% desde la UI de administración sin tocar código ni redeployar.

#### Roles base iniciales (semilla extensible desde UI)
| Rol base (`slug`) | `isSystem` | Alcance inicial típico |
| --- | --- | --- |
| `customer` | `true` | Carrito propio, direcciones propias, pedidos propios, perfil propio. |
| `catalog_manager` | `false` | Gestión de productos, variantes, categorías, marcas, imágenes e inventario. |
| `order_manager` | `false` | Lectura y actualización de estado de todos los pedidos y gestión de cupones. |
| `support_agent` | `false` | Lectura de pedidos y clientes para atención (sin borrado ni cambios de roles/precios). |
| `super_admin` | `true` | Control total del sistema, incluida la gestión de roles, permisos y usuarios desde la UI. |

> Cualquier rol adicional (ej. `inventory_auditor`, `content_editor`, `finance_viewer`) se crea y configura desde la UI asignando permisos del catálogo existente.

#### Catálogo base de permisos (2 capas: UI + Recursos/Datos)
- **Capa 1 — Acceso a secciones/menús de UI (`scope = ui`):**
  `ui:admin:access`, `ui:catalog:view`, `ui:orders:view`, `ui:coupons:view`, `ui:customers:view`, `ui:roles:view`, `ui:audit:view`.
- **Capa 2 — Acciones sobre recursos con alcance (`own` vs. `all`):**
  - **Catálogo:** `products:read`, `products:create`, `products:update`, `products:delete`, `inventory:update`, `categories:manage`, `brands:manage`.
  - **Carrito y direcciones:** `cart:manage:own`, `addresses:manage:own`.
  - **Pedidos y cupones:** `orders:create:own`, `orders:read:own`, `orders:read:all`, `orders:update:status`, `coupons:manage`.
  - **Usuarios, roles y auditoría:** `users:read`, `users:assign_roles`, `roles:read`, `roles:manage`, `audit:read`.

#### Resolución, caché, revocación en caliente y auditoría
- **Resolución autoritativa sin saturar DB ni inflar el JWT:** `PermissionsGuard` resuelve el set efectivo `{ active, permissionVersion, roles, permissions }` del `userId` usando una caché indexada únicamente por **`userId`** (`rbac:user:<userId>` — en memoria para instancia única y en **Redis compartido** al escalar a múltiples réplicas) con TTL corto (ej. 60 s), **nunca** confiando en `jwt.permVersion` como clave de caché.
- **Invalidación en caliente y desfase de versión:** al modificar un rol, sus permisos (`RolePermission`), las asignaciones (`UserRole`) o desactivar un usuario desde la UI, el server incrementa `User.permissionVersion` en DB y **borra inmediatamente** `rbac:user:<userId>` de la caché compartida. Si en una petición posterior `jwt.permVersion < current.permissionVersion`, el server **evalúa siempre contra los permisos vigentes recién cargados** (si la cuenta fue desactivada responde `401` y revoca sus `RefreshToken`; si perdió un permiso responde `403` de inmediato sin esperar los 15 min del JWT).
- **Contrato hacia el client (`GET /api/v1/auth/me`):** devuelve `{ id, name, email, roles: string[], permissions: string[] }` resueltos desde el estado autoritativo para que Next.js filtre rutas, menús, secciones y botones de forma determinista.
- **Auditoría:** toda creación/edición/eliminación de roles, cambio en `RolePermission`, asignación en `UserRole` e intento denegado (`403`) en rutas administrativas se registra en log de auditoría (`actorId`, `action`, `target`, `timestamp`).

### 4.4. Seguridad adicional en `server/` y revocación en `logout`
- **Revocación precisa en `POST /api/v1/auth/logout`:** requiere `Authorization: Bearer <accessToken>` válido (`JwtAuthGuard`, responde `401` sin sesión) y acepta la cookie `refresh_token` (`Cookie: refresh_token=<valor>`) para hashear y revocar **exactamente esa sesión** en `RefreshToken` (manteniendo intactas sesiones válidas en otros dispositivos) y limpiar la cookie `refresh_token` (`Max-Age=0`). Si se llama a `/logout` con Bearer válido pero sin cookie `refresh_token`, el server revoca los refresh tokens activos del usuario como fallback seguro.
- **Rate limiting:** aplicar `@nestjs/throttler` en `/api/v1/auth/login` y `/api/v1/auth/register` para frenar fuerza bruta y enumeración.
- **Protección CSRF en `/auth/refresh`:** además de `SameSite=Lax`, validar que la petición use `POST` y, cuando venga de un navegador, verificar cabecera `Origin` contra la lista blanca de orígenes permitidos en CORS.

### 4.5. Flujo de referencia (`client/` Next.js 16 ↔ `server/` NestJS 12)

```text
Navegador                 Next.js 16 (Vercel / BFF)                 NestJS 12 (API)
   │                                │                                      │
   │ 1. Submit Login (Server Action)│                                      │
   ├───────────────────────────────>│ 2. POST /api/v1/auth/login           │
   │                                │    (+ X-Cart-Session si existe)      │
   │                                ├─────────────────────────────────────>│
   │                                │    Valida Argon2id, fusiona carrito, │
   │                                │    crea RefreshToken (SHA-256 en DB) │
   │                                │ 3. 200 { accessToken, user }         │
   │                                │    + Set-Cookie: refresh_token       │
   │ 4. Set-Cookie (first-party,    │<─────────────────────────────────────┤
   │    HttpOnly, Secure, Lax):     │                                      │
   │    petshop_access +            │                                      │
   │    petshop_refresh             │                                      │
   │<───────────────────────────────┤                                      │
   │                                │                                      │
   │ 5. Navega a /checkout (RSC)    │                                      │
   ├───────────────────────────────>│ 6. GET /api/v1/orders                │
   │                                │    Authorization: Bearer <access>    │
   │                                ├─────────────────────────────────────>│
   │                                │ 7. 200 { data: [...] }               │
   │ 8. HTML renderizado (SSR)      │<─────────────────────────────────────┤
   │<───────────────────────────────┤                                      │
```

### 4.6. Carrito de invitado y fusión
- El cliente invitado recibe un identificador opaco persistido en Next.js como cookie `httpOnly` `petshop_cart_session` (first-party) que el BFF reenvía a NestJS como header `X-Cart-Session` (o cookie `cart_session` directa en pruebas de API).
- Al invocar `POST /api/v1/auth/login` o `POST /api/v1/auth/register` con `X-Cart-Session`, el server fusiona el carrito de invitado con el del usuario (`SRV-007`) y el client limpia la cookie `petshop_cart_session`.

### 4.7. Nombres canónicos de cookies
| Origen | Cookie | Propósito | Flags |
| --- | --- | --- | --- |
| **NestJS (`server/`)** | `refresh_token` | Refresh token opaco emitido por `/auth/login`, `/auth/register` y `/auth/refresh` | `HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth` |
| **NestJS (`server/`)** | `cart_session` | Identificador alternativo de carrito invitado en llamadas directas a API | `HttpOnly; Secure; SameSite=Lax; Path=/api/v1/cart` |
| **Next.js (`client/` BFF)** | `petshop_access` | `accessToken` JWT almacenado first-party en el origen de Vercel | `HttpOnly; Secure; SameSite=Lax; Path=/` |
| **Next.js (`client/` BFF)** | `petshop_refresh` | Copia first-party del `refresh_token` para llamadas BFF a `/auth/refresh` y `/auth/logout` | `HttpOnly; Secure; SameSite=Lax; Path=/` |
| **Next.js (`client/` BFF)** | `petshop_cart_session` | Identificador de carrito invitado reenviado como `X-Cart-Session` hacia NestJS | `HttpOnly; Secure; SameSite=Lax; Path=/` |

---

## 5. Impacto en issues y contrato OpenAPI

| Artefacto / Issue | Impacto concreto |
| --- | --- |
| **`SRV-005` (#13)** | Implementa el módulo `modules/auth/` y el esquema RBAC base (`User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `RefreshToken` en `server/src/prisma/contract.prisma` + seed de roles/permisos base) con **Argon2id** (paquete `argon2` o `@node-rs/argon2` compatible con Node/Jest y Bun), JWT access (15m) + refresh cookie `httpOnly` rotatoria (7d), endpoints `POST /api/v1/auth/register` (siempre rol `customer`), `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` (revocando la sesión de la cookie `refresh_token`), `GET /api/v1/auth/me` (devolviendo `roles` y `permissions`), `JwtAuthGuard`, `PermissionsGuard` (`@RequirePermissions`) y `@nestjs/throttler`. **Desbloqueado al cerrar `ARQ-001`.** |
| **`WEB-009` (#29)** | Implementa `/login` (pestañas Ingresar / Crear cuenta) usando Server Actions + `useActionState` en Next.js 16. Guarda `accessToken` y `refresh_token` en las cookies first-party `petshop_access` y `petshop_refresh` (nunca en `localStorage`), reenvía `X-Cart-Session` (desde `petshop_cart_session`) si existe, renueva en `proxy.ts` / Route Handler `/api/auth/refresh` para navegación RSC (validando `next` como ruta relativa interna contra Open Redirect y nunca mutando cookies en render de RSC) y en línea en Server Actions, reenvía `Cookie: refresh_token=...` en `/auth/refresh` y `/auth/logout`, y expone el helper de permisos (`permissions` desde `/auth/me`) para ocultar toda sección/acción sin permiso. |
| **Issues futuros (Gestión de Roles y Permisos en UI)** | El CRUD administrativo de roles, asignación de permisos (`RolePermission`) y asignación de roles a usuarios (`UserRole`) se implementará en issues dedicados posteriores (`SRV` + `WEB`), apoyándose directamente en las 5 tablas RBAC y el decorador `@RequirePermissions` definidos aquí, sin requerir cambios de arquitectura ni redeploys al crear nuevos roles. |
| **`docs/api/openapi.yaml`** | Los `securitySchemes` (`BearerAuth`, `RefreshCookie`, `CartSessionHeader`, `CartSessionCookie`) y las rutas `/api/v1/auth/*` ya coinciden con esta decisión. **Nota de alineación para `SRV-005`:** `SRV-005` exige HTTP `422` para credenciales inválidas (`"Las credenciales no coinciden con nuestros registros."`) y correo duplicado (`"Este correo ya está registrado."`), mientras que `docs/api/openapi.yaml` actualmente documenta `401` y `409` respectivamente; además `AuthUser` deberá evolucionar de `role: string` a `roles: string[]` + `permissions: string[]`. Todo ello se sincronizará en `openapi.yaml` al implementar `SRV-005`. |

---

## 6. Consecuencias

### Positivas
- Cero exposición de JWT en `localStorage` o JavaScript del navegador (resistencia a XSS).
- Funciona de forma idéntica en desarrollo local y en producción con dominios separados (Vercel + API externa) sin depender de cookies third-party.
- Revocación real de sesiones (logout y detección de robo/reuso) gracias a la tabla `RefreshToken` con hash SHA-256 y rotación.
- Contraseñas protegidas con **Argon2id**, resistente a ataques por GPU/ASIC.
- Total compatibilidad con los `securitySchemes` ya publicados en [openapi.yaml](../api/openapi.yaml) y con tests E2E ligeros en NestJS.

### Negativas / compromisos aceptados
- Requiere mantener una tabla `RefreshToken` en PostgreSQL y una tarea periódica o limpieza oportunista de tokens expirados.
- El client Next.js 16 debe canalizar llamadas autenticadas a través de Server Components, Server Actions o Route Handlers internos (en lugar de `fetch` directo desde el navegador con tokens expuestos), lo cual ya coincide con las reglas de `CLAUDE.md` (Server Components por defecto y mutaciones con Server Actions).
- Requiere gestionar dos secretos/configuraciones de entorno en `server/` (`JWT_SECRET`, tiempos de expiración y orígenes CORS permitidos).

---

## 7. Referencias
- Issue [ARQ-001 (#3)](https://github.com/KEVIN-117/online-pet-store/issues/3)
- Issue [SRV-005 (#13)](https://github.com/KEVIN-117/online-pet-store/issues/13) y [WEB-009 (#29)](https://github.com/KEVIN-117/online-pet-store/issues/29)
- Contrato OpenAPI v1: [docs/api/openapi.yaml](../api/openapi.yaml)
- Especificación UI/UX: [docs/design/ui-ux-spec.md](../design/ui-ux-spec.md) (§3.6) y prototipo [docs/design/prototype/login.html](../design/prototype/login.html)
- OWASP Password Storage Cheat Sheet (Argon2id) y NestJS Authentication docs
- Referencias de diseño RBAC:
  - LoginRadius — *How to Design an Effective RBAC System* (`https://www.loginradius.com/blog/identity/design-effective-rbac-system`)
  - ByteByteGo — *How Do We Design a Permission System?* (`https://bytebytego.com/guides/how-do-we-design-a-permission-system/`)
  - NocoBase — *How to Design an RBAC (Role-Based Access Control) System* (`https://www.nocobase.com/blog/how-to-design-rbac-role-based-access-control-system/`)
