# PetShop Server

API backend de **PetShop** construida con **NestJS 12** (Express 5, CommonJS vía `require(esm)`), **TypeScript 6**, **Prisma 5** (PostgreSQL) y gestionada con **Bun**.

> Decisión de arquitectura y estructura objetivo de módulos: [../docs/adr/0002-migracion-nestjs-12.md](../docs/adr/0002-migracion-nestjs-12.md).

## Requisitos mínimos de runtime

- **Gestor de paquetes:** Bun `1.x`
- **Ejecución:** Node.js `>= 20.19` (o `>= 22.12`) / Bun `1.x`
- **Tests (Jest 30 con paquetes ESM de NestJS 12):** Node.js `>= 24.9`

## Instalación y ejecución

```bash
bun install
bunx prisma generate

# Desarrollo
bun run start:dev

# Build y producción
bun run build
bun run start:prod
```

## Verificación y tests

```bash
bunx tsc --noEmit
bun run lint
bun run test -- src/app.controller.spec.ts
bun run test:e2e -- test/app.e2e-spec.ts
```

## Endpoints base

- `GET /health` → `{ "status": "ok" }`
- `GET /doc` → Documentación OpenAPI (Swagger)
- Prefijo global de API: `/api`

## Estándares y flujo de trabajo

- Guías de backend (NestJS) y flujo de trabajo: [../CLAUDE.md](../CLAUDE.md) y [../AGENTS.md](../AGENTS.md).
