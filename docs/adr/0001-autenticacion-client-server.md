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
    - Para **navegación SSR/RSC**, la renovación cuando `petshop_access` falta o expiró se realiza en **`proxy.ts`** (middleware de Next.js 16) o redirigiendo a un Route Handler dedicado (`GET /api/auth/refresh?next=<ruta>`) que sí puede emitir `Set-Cookie`, **nunca** invocando `POST /api/v1/auth/refresh` durante el render de un RSC.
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
  - Claims mínimos: `sub` (ID del usuario), `role` (`customer` | `admin`), `iat`, `exp`. No incluir PII sensible (ni contraseña, ni dirección, ni teléfono).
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

### 4.3. Seguridad adicional en `server/` y revocación en `logout`
- **Guards y RBAC:** `JwtAuthGuard` valida firma y expiración del `accessToken` y adjunta `{ userId, role }` al request; `RolesGuard` verifica permisos por rol (`customer`, `admin`). Sin sesión o token inválido → `401`; rol o propiedad insuficiente → `403`.
- **Revocación precisa en `POST /api/v1/auth/logout`:** requiere `Authorization: Bearer <accessToken>` válido (`JwtAuthGuard`, responde `401` sin sesión) y acepta la cookie `refresh_token` (`Cookie: refresh_token=<valor>`) para hashear y revocar **exactamente esa sesión** en `RefreshToken` (manteniendo intactas sesiones válidas en otros dispositivos) y limpiar la cookie `refresh_token` (`Max-Age=0`). Si se llama a `/logout` con Bearer válido pero sin cookie `refresh_token`, el server revoca los refresh tokens activos del usuario como fallback seguro.
- **Propiedad de recursos:** un cliente (`customer`) solo puede ver y modificar sus propios carritos, direcciones y pedidos; intentar operar sobre recursos ajenos responde `403` o `404` según el endpoint.
- **Rate limiting:** aplicar `@nestjs/throttler` en `/api/v1/auth/login` y `/api/v1/auth/register` para frenar fuerza bruta y enumeración.
- **Protección CSRF en `/auth/refresh`:** además de `SameSite=Lax`, validar que la petición use `POST` y, cuando venga de un navegador, verificar cabecera `Origin` contra la lista blanca de orígenes permitidos en CORS.

### 4.4. Flujo de referencia (`client/` Next.js 16 ↔ `server/` NestJS 12)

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

### 4.5. Carrito de invitado y fusión
- El cliente invitado recibe un identificador opaco persistido en Next.js como cookie `httpOnly` `petshop_cart_session` (first-party) que el BFF reenvía a NestJS como header `X-Cart-Session` (o cookie `cart_session` directa en pruebas de API).
- Al invocar `POST /api/v1/auth/login` o `POST /api/v1/auth/register` con `X-Cart-Session`, el server fusiona el carrito de invitado con el del usuario (`SRV-007`) y el client limpia la cookie `petshop_cart_session`.

### 4.6. Nombres canónicos de cookies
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
| **`SRV-005` (#13)** | Implementa el módulo `modules/auth/` (y modelo `User` + `RefreshToken` en `server/src/prisma/contract.prisma`) con **Argon2id** (paquete `argon2` o `@node-rs/argon2` compatible con Node/Jest y Bun), JWT access (15m) + refresh cookie `httpOnly` rotatoria (7d), endpoints `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` (revocando la sesión de la cookie `refresh_token`), `GET /api/v1/auth/me`, `JwtAuthGuard`, `RolesGuard` y `@nestjs/throttler`. **Desbloqueado al cerrar `ARQ-001`.** |
| **`WEB-009` (#29)** | Implementa `/login` (pestañas Ingresar / Crear cuenta) usando Server Actions + `useActionState` en Next.js 16. Guarda `accessToken` y `refresh_token` en las cookies first-party `petshop_access` y `petshop_refresh` (nunca en `localStorage`), reenvía `X-Cart-Session` (desde `petshop_cart_session`) si existe, renueva en `proxy.ts` / Route Handler `/api/auth/refresh` para navegación RSC (nunca mutando cookies en render de RSC) y en línea en Server Actions, y reenvía `Cookie: refresh_token=...` en `/auth/refresh` y `/auth/logout`. |
| **`docs/api/openapi.yaml`** | Los `securitySchemes` (`BearerAuth`, `RefreshCookie`, `CartSessionHeader`, `CartSessionCookie`) y las rutas `/api/v1/auth/*` ya coinciden con esta decisión. **Nota de alineación para `SRV-005`:** `SRV-005` exige HTTP `422` para credenciales inválidas (`"Las credenciales no coinciden con nuestros registros."`) y correo duplicado (`"Este correo ya está registrado."`), mientras que `docs/api/openapi.yaml` actualmente documenta `401` y `409` respectivamente; al implementar `SRV-005` se sincronizará `openapi.yaml` para que contrato y tests coincidan al 100%. |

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
