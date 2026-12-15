# PetShop Server (Prototipo NestJS heredado)

> **Nota:** este directorio contiene el prototipo inicial en **NestJS + Prisma** (gestionado con **Bun**). El backend definitivo se implementará en **Go 1.27+ con [Laravel Go](https://laravel.com/go)** dentro del milestone **Server** (`SRV-*`). No agregues funcionalidad nueva sobre este servidor heredado.

## Instalación y ejecución (prototipo actual)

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

- Estándares de backend (Laravel Go) y flujo de trabajo: [../CLAUDE.md](../CLAUDE.md) y [../AGENTS.md](../AGENTS.md).
