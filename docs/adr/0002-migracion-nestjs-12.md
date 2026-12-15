# ADR-0002: Plan de migración del server de NestJS 10 a NestJS 12

- **Estado:** Propuesto
- **Fecha:** 2026-12-14
- **Issue:** [ARQ-006](https://github.com/KEVIN-117/online-pet-store/issues/6)
- **Alcance:** `server/`, `server/Dockerfile`, CI (`docker-publish.yml` y tests del server)

---

## 1. Contexto

El backend actual en `server/` está implementado con **NestJS 10**, **Prisma 5** (PostgreSQL) y gestionado con **Bun** (`server/bun.lock`, `server/Dockerfile` sobre `oven/bun:1-alpine`). Antes de iniciar la construcción de los módulos de negocio del milestone **Server** (`products`, `cart`, `orders`, `users`), necesitamos fijar el plan de actualización a **NestJS 12** (última versión estable), la estrategia con Prisma y la estructura objetivo de `server/src/`.

### Estado base verificado en `server/`

| Área | Estado actual (`server/package.json` / `server/bun.lock`) |
| --- | --- |
| Core NestJS | `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/testing` en `^10.0.0` (`10.4.22`); `@nestjs/cli` `10.4.9`; `@nestjs/schematics` `10.2.3` |
| Módulos oficiales | `@nestjs/serve-static` `^4.0.2` (`path-to-regexp@0.2.5`); `@nestjs/swagger` `^8.0.7` (`8.1.1`) |
| HTTP / Express | `express@4.22.1` (transitivo de `@nestjs/platform-express`), con `@types/express` `^5.0.0` (`5.0.6`) en `devDependencies` |
| ORM / BD | `prisma` y `@prisma/client` `^5.22.0` (`server/prisma/schema.prisma`, PostgreSQL, sin `migrations/` ni `seed.ts`) |
| Compilación / Lint | `typescript` `^5.1.3` (`5.9.3`), `module: "commonjs"`, `target: "ES2021"`, `strictNullChecks: false`, `noImplicitAny: false`; `eslint` `^8.0.0` (`8.57.1`) con `.eslintrc.js` legacy |
| Tests | `jest` `^29.5.0` (`29.7.0`), `ts-jest` `^29.1.0` (`29.4.15`), `supertest` `^7.0.0` (`7.3.2`) |
| Runtime / Docker | `server/Dockerfile` usa `oven/bun:1-alpine` (`CMD ["bun", "dist/main.js"]`); `server/package.json` conserva `"start:prod": "node dist/main"` y `@types/node` `^20.3.1` |

### Puntos sensibles detectados en el código actual

1. **`ServeStaticModule` (`server/src/app.module.ts`):** registra `ServeStaticModule.forRoot({ rootPath: join(__dirname, '..', 'public') })` con `@nestjs/serve-static@4.0.2`. En NestJS 11 (Express 5 / `path-to-regexp` v8), los comodines sin nombre (`*`) lanzan error y requieren `@nestjs/serve-static` v5+.
2. **`SwaggerModule` y prefijo global (`server/src/main.ts`):** usa `app.setGlobalPrefix('api')` y `SwaggerModule.setup('doc', app, documentFactory)` con factory diferido (patrón ya compatible con v11/v12, pero requiere actualizar `@nestjs/swagger` en sintonía con el core).
3. **`PrismaService` duplicado (`server/src/app.module.ts` y `server/src/app/core/prisma/prisma.module.ts`):** `PrismaService` implementa `OnModuleInit` y está declarado en `providers` tanto de `PrismaModule` como de `AppModule`, provocando doble instanciación y doble llamada a `onModuleInit()`. Además no implementa `OnModuleDestroy` para cerrar conexiones limpiamente.
4. **Módulos prototipo:** `server/src/app/module/user/` y `server/src/app/module/post/` corresponden al prototipo inicial y no siguen la estructura objetivo de PetShop.

---

## 2. Decisión

Adoptamos **NestJS 12** como stack definitivo de `server/`, ejecutando la migración de forma **incremental en dos saltos** (`10 → 11` y `11 → 12`) en lugar de un salto directo `10 → 12`:

1. **Salto 1 (`SRV-001`): NestJS 10 → NestJS 11.** Aísla los breaking changes de **Express 5** (`path-to-regexp` v8), `@nestjs/serve-static` y `@nestjs/swagger`, y corrige la duplicación de `PrismaService`.
2. **Salto 2 (`SRV-013`): NestJS 11 → NestJS 12.** Ejecuta la transición a paquetes core **ESM-only**, **TypeScript 6**, **Jest 30**, **ESLint 9+ flat config** y el nuevo orden **dependency-first** de lifecycle hooks usando `nest upgrade` sobre una base v11 ya estable.
3. **Prisma congelado en `^5.22.0` durante ambos saltos.** No se mezcla el upgrade de mayor de Prisma (6/7) con los upgrades de NestJS para evitar múltiples vectores de ruptura simultáneos.
4. **Estructura modular limpia en `server/src/`** centrada en `core/` y `modules/{products,cart,orders,users}`.

---

## 3. Plan de migración por fases

### Fase 1 — Salto `10 → 11` (`SRV-001`)

**Cambios esperados:**
- Actualizar `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/testing`, `@nestjs/cli` y `@nestjs/schematics` a `^11`.
- Actualizar `@nestjs/serve-static` a `^5` (compatible con Express 5 y `path-to-regexp` v8) y `@nestjs/swagger` a `^11`.
- Auditar rutas y comodines: cualquier ruta con `*` sin nombre debe pasar a sintaxis Express 5 (`*path`). Verificar `ServeStaticModule` en `server/src/app.module.ts` y `SwaggerModule.setup('doc', ...)` + `app.setGlobalPrefix('api')` en `server/src/main.ts`.
- Eliminar `PrismaService` duplicado de `AppModule.providers` (manteniéndolo exportado desde `PrismaModule`) e implementar `OnModuleDestroy` (`await this.$disconnect()`).
- Regenerar `server/bun.lock` con `bun install`.

**Riesgos específicos de Fase 1:**
- `path-to-regexp` v8 rechaza patrones legacy (`*`, grupos regex sin nombre) en rutas, `ServeStaticModule` o `setGlobalPrefix`.
- Cambios en `ParseDatePipe` / `ValidationPipe` y códigos de estado por defecto de Express 5.

**Verificación obligatoria (`SRV-001`):**
1. `cd server && bun run build` (compilación sin errores).
2. `cd server && bun run test -- src/app.controller.spec.ts` y tests unitarios de `prisma.service.spec.ts` en verde.
3. `cd server && bun run test:e2e` en verde.
4. Arranque local y comprobación de `GET /doc` (Swagger, registrado sin `useGlobalPrefix: true` en `main.ts`) y archivos estáticos en `server/public/`.
5. Build de imagen Docker (`docker compose build server`) y CI del PR en verde.

---

### Fase 2 — Salto `11 → 12` (`SRV-013`)

**Cambios esperados:**
- Previsualizar y ejecutar el upgrade asistido desde v11 con el CLI oficial:
  ```bash
  cd server
  bunx @nestjs/cli@latest upgrade --dry-run
  bunx @nestjs/cli@latest upgrade
  ```
- **Paquetes core ESM-only:** NestJS 12 distribuye `@nestjs/*` como ESM puro. La aplicación puede mantenerse temporalmente en CommonJS vía `require(esm)` (requiere **Node.js `>= 20.19.0` / `>= 22.12.0`** o Bun 1.x), o migrar explícitamente a `"type": "module"` con extensiones `.js` en imports relativos y reemplazo de `__dirname` (`import.meta.dirname`). Se decidirá mantener CJS con `require(esm)` salvo que los módulos de dominio ya estén estables para ESM puro.
- **Lifecycle hooks (`dependency-first`):** NestJS 12 ejecuta `onModuleInit`, `onModuleDestroy`, `beforeApplicationShutdown` y `onApplicationShutdown` respetando orden topológico de dependencias (dependencias antes que dependientes) y añade soporte nativo de graceful shutdown en Express 5. Habilitar `app.enableShutdownHooks()` en `main.ts` y verificar que `PrismaService` cierra conexiones al final del drenado.
- **Decorador `@Optional()` en herencia:** verificar que cualquier constructor sobreescrito conserve explícitamente `@Optional()`.
- **Toolchain:** actualizar a **TypeScript 6** (activando progresivamente `strictNullChecks: true` y `noImplicitAny: true` en `server/tsconfig.json`), **Jest 30** (requiere Node.js `24.9+` en CI si corre sobre Node) y migrar `server/.eslintrc.js` a **ESLint 9+ flat config** (`eslint.config.mjs`) en línea con `client/`.

**Riesgos específicos de Fase 2:**
- **Incompatibilidad CJS/ESM con `ts-jest` / Jest 30:** `ts-jest` puede requerir configuración ESM o `--experimental-vm-modules` al importar paquetes ESM-only de `@nestjs/*`.
- **Diferencias Bun vs. Node.js 24.9+:** ejecutar el build y runtime en `oven/bun:1-alpine` mientras Jest 30 corre en CI puede ocultar diferencias en `require(esm)` o resolución de módulos si no se valida el mismo runtime en CI y Docker.
- **Endurecimiento de `tsconfig.json`:** activar `strictNullChecks` puede destapar errores en DTOs y servicios del prototipo.

**Verificación obligatoria (`SRV-013`):**
1. `cd server && bun run build` y `bunx tsc --noEmit` limpios.
2. `cd server && bun run lint` limpio con la nueva flat config de ESLint.
3. Tests unitarios y E2E (`bun run test`, `bun run test:e2e`) en verde en CI.
4. Prueba de arranque en contenedor Docker y verificación de graceful shutdown (`SIGTERM` cerrando servidor HTTP y conexión Prisma sin errores).
5. CI del PR (`build-server` en `docker-publish.yml`) en verde.

---

## 4. Estrategia con Prisma

- **Durante `SRV-001` y `SRV-013`:** mantener `prisma` y `@prisma/client` fijados en `^5.22.0`. Esto evita combinar la migración de NestJS/Express/ESM con los breaking changes de Prisma 6/7 (cambios de generador, driver adapters y drops de APIs).
- **Higiene inmediata en `SRV-001`:**
  - Eliminar la declaración duplicada de `PrismaService` en `AppModule`.
  - Implementar `OnModuleDestroy` en `PrismaService` (`await this.$disconnect()`).
  - Inicializar migraciones versionadas en `server/prisma/migrations/` cuando se definan los modelos de PetShop (`Product`, `Cart`, `Order`, `User`).
- **Issue posterior (fuera de `SRV-001`/`SRV-013`):** evaluar el salto de Prisma 5 → 6/7 de forma aislada una vez el servidor corra estable en NestJS 12 con cobertura de tests de integración.

---

## 5. Estructura objetivo de `server/src/`

Reemplazamos `server/src/app/module/{user,post}` (prototipo) por una estructura modular plana y predecible alineada con el dominio de PetShop:

```text
server/src/
├── main.ts                       # Bootstrap, ValidationPipe, Swagger, shutdown hooks
├── app.module.ts                 # Ensamblado de core y módulos de dominio
├── core/
│   ├── config/                   # Validación de variables de entorno (envs.ts con zod)
│   ├── prisma/                   # PrismaModule (global) y PrismaService
│   ├── auth/                     # Guards JWT, decoradores de rol y policies
│   └── filters/                  # Filtros globales de excepciones HTTP (401/403/404/422)
└── modules/
    ├── products/
    │   ├── products.module.ts
    │   ├── products.controller.ts
    │   ├── products.service.ts
    │   ├── dto/
    │   ├── entities/
    │   └── products.service.spec.ts
    ├── cart/
    │   ├── cart.module.ts
    │   ├── cart.controller.ts
    │   ├── cart.service.ts
    │   ├── dto/
    │   ├── entities/
    │   └── cart.service.spec.ts
    ├── orders/
    │   ├── orders.module.ts
    │   ├── orders.controller.ts
    │   ├── orders.service.ts     # Cálculo de precios/totales y descuento de stock transaccional
    │   ├── dto/
    │   ├── entities/
    │   └── orders.service.spec.ts
    └── users/
        ├── users.module.ts
        ├── users.controller.ts
        ├── users.service.ts
        ├── dto/
        ├── entities/
        └── users.service.spec.ts
```

**Convenciones clave por módulo:**
- Los controllers son delgados: validan DTOs y delegan en servicios de dominio testeables sin HTTP.
- Dinero almacenado y calculado siempre en enteros (centavos) en el servidor; nunca `float64` ni montos confiados desde el cliente.
- Descuento de stock y creación de pedido en una sola transacción de Prisma (`$transaction`).

---

## 6. Runtime (Node.js / Bun) en Docker y CI

| Entorno | Runtime recomendado | Notas |
| --- | --- | --- |
| **Gestor de paquetes y scripts locales** | **Bun `1.x`** (`server/bun.lock`) | Único gestor del monorepo (`bun install --frozen-lockfile`, `bun run ...`). |
| **Docker (`server/Dockerfile`)** | `oven/bun:1-alpine` (en `SRV-001`) | Mantener `oven/bun:1-alpine` mientras `bun dist/main.js` sea 100% compatible con Prisma y NestJS 11/12. Si en `SRV-013` Prisma o NestJS 12 ESM presentan incompatibilidades en runtime con Bun, usar multi-stage build con `oven/bun:1-alpine` para install/build y `node:24-alpine` (`>= 24.9`) para producción. |
| **CI (tests Jest 30 en `SRV-013`)** | **Node.js `24.9+`** + **Bun `1.x`** | Jest 30 y NestJS 12 ESM garantizan soporte oficial sobre Node `24.9+`. Actualizar `@types/node` en `SRV-013` y alinear `"start:prod"` en `server/package.json` con el runtime elegido en `server/Dockerfile`. |

---

## 7. Consecuencias

### Positivas
- Cada salto (`SRV-001` y `SRV-013`) tiene un conjunto acotado de breaking changes, fácil de depurar y revertir si falla en CI.
- Congelar Prisma 5 evita depurar errores de ORM al mismo tiempo que errores de Express 5 o ESM.
- La estructura `src/core/` + `src/modules/{products,cart,orders,users}` deja listo el terreno para los issues de negocio sin arrastrar el prototipo `user`/`post`.

### Negativas / deuda aceptada
- Requiere dos PRs de infraestructura (`SRV-001` y `SRV-013`) antes de quedar en la última versión de NestJS.
- `CLAUDE.md` y `server/README.md` todavía mencionan una migración a Laravel Go; deberán alinearse con esta decisión en un follow-up tras aprobar este ADR.

---

## 8. Referencias

- [NestJS Migration Guide (oficial)](https://docs.nestjs.com/migration-guide)
- [server/package.json](../../server/package.json)
- [server/Dockerfile](../../server/Dockerfile)
- [server/src/app.module.ts](../../server/src/app.module.ts)
- [server/src/main.ts](../../server/src/main.ts)
- [server/src/app/core/prisma/prisma.service.ts](../../server/src/app/core/prisma/prisma.service.ts)
