# PetShop Server (NestJS)

> API de la tienda en **NestJS + Prisma**, gestionada con **Bun**. Hoy está en NestJS 10. La migración a **NestJS 12** (10 → 11 → 12, según la [guía oficial](https://docs.nestjs.com/migration-guide)) está planificada en el milestone **Server**: ARQ-006, SRV-001 y SRV-013.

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

## Referencias

- Estándares de backend (NestJS) y flujo de trabajo: [../CLAUDE.md](../CLAUDE.md) y [../AGENTS.md](../AGENTS.md).
