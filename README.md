# PetShop — Online Pet Store

![Architecture](pets-architecture.png)

## Stack

| Área | Tecnología |
| --- | --- |
| **Server** | [NestJS 12](https://docs.nestjs.com) (TypeScript 6, según [ADR-0002](docs/adr/0002-migracion-nestjs-12.md)), **Prisma 5**, **PostgreSQL**, **Bun** |
| **Client** | **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4**, **TypeScript** estricto, **Bun** |
| **Infra & CI** | Docker / `docker-compose`, GitHub Actions (imágenes en `ghcr.io` / GitHub Packages), Vercel (preview del client) |

> **Estado actual de `server/`:** corre sobre **NestJS 12 + TypeScript 6 + Prisma 5** gestionado con **Bun** (migración incremental completada en `ARQ-006`, `SRV-001` y `SRV-013`). La decisión de arquitectura y la estructura objetivo de módulos (`products`, `cart`, `orders`, `users`) están documentadas en [docs/adr/0002-migracion-nestjs-12.md](docs/adr/0002-migracion-nestjs-12.md).

## Estructura del repositorio

```text
online-pet-store/
├── client/                  # Tienda en Next.js 16 + React 19 (Bun)
│   └── src/
│       ├── app/             # App Router (Server Components por defecto)
│       ├── modules/         # Módulos de dominio (products, orders, users)
│       ├── components/      # Componentes reutilizables de UI
│       └── lib/             # Utilidades compartidas
├── server/                  # API backend en NestJS + Prisma + PostgreSQL (Bun)
├── docs/
│   ├── adr/                 # Architecture Decision Records (ej. 0002-migracion-nestjs-12.md)
│   ├── design/              # Prototipo HTML, tokens.json y ui-ux-spec.md
│   └── specs/               # Especificaciones por issue (<ID>.md)
├── .github/                 # Workflows de CI (Docker GHCR, PR title) y plantillas
├── .claude/                 # Configuración, agentes, hooks y skills para Claude Code
├── .agents/                 # Configuración, hooks y skills para Antigravity / Gemini
├── CLAUDE.md                # Guía principal del proyecto para agentes
└── AGENTS.md                # Punto de entrada para Antigravity / Gemini (reutiliza CLAUDE.md)
```

## Inicio rápido

### Client (`client/`)

```bash
cd client
bun install
bun run dev
```

Otros comandos útiles en `client/`:

```bash
bun run lint
bunx tsc --noEmit
bun run build
```

### Server (`server/`)

```bash
cd server
bun install
bunx prisma generate
bun run start:dev
```

Otros comandos útiles en `server/`:

```bash
bun run lint
bun run test -- src/app.controller.spec.ts
bun run build
```

## Documentación y flujo de agentes

- **Guías y estándares:** [CLAUDE.md](CLAUDE.md) y [AGENTS.md](AGENTS.md).
- **Diseño y criterios UI/UX:** [docs/design/ui-ux-spec.md](docs/design/ui-ux-spec.md), [docs/design/tokens.json](docs/design/tokens.json) y [docs/design/prototype/](docs/design/prototype/).
- **Specs por issue:** [docs/spec-template.md](docs/spec-template.md).
