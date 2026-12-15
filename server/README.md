# PetShop Server

API backend de **PetShop** construida con **NestJS 11** (Express 5), **Prisma 5** (PostgreSQL) y gestionada con **Bun**.

> Plan de evolución a NestJS 12 (`SRV-013`) y estructura objetivo de módulos: [../docs/adr/0002-migracion-nestjs-12.md](../docs/adr/0002-migracion-nestjs-12.md).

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
