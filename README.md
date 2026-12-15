# PetShop — Online Pet Store

![Architecture](pets-architecture.png)

## Stack

| Área | Tecnología |
| --- | --- |
| **Server** | [NestJS](https://docs.nestjs.com) (TypeScript), **Prisma**, **PostgreSQL**, gestionado con **Bun** |
| **Client** | **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4**, **TypeScript** estricto, **Bun** |
| **Infra & CI** | Docker / `docker-compose`, GitHub Actions (imágenes en `ghcr.io` / GitHub Packages), Vercel (preview del client) |

> **Estado actual de `server/`:** NestJS 10 con Prisma, gestionado con Bun. La migración a **NestJS 12** (10 → 11 → 12, según la [guía oficial](https://docs.nestjs.com/migration-guide)) está planificada en el milestone **Server**: ARQ-006, SRV-001 y SRV-013.

## Estructura del repositorio

```text
online-pet-store/
├── client/                  # Tienda en Next.js 16 + React 19 (Bun)
│   └── src/
│       ├── app/             # App Router (Server Components por defecto)
│       ├── modules/         # Módulos de dominio (products, orders, users)
│       ├── components/      # Componentes reutilizables de UI
│       └── lib/             # Utilidades compartidas
├── server/                  # API backend en NestJS + Prisma
├── docs/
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
bunx prisma migrate dev
bun run start:dev
```

## Documentación y flujo de agentes

- **Guías y estándares:** [CLAUDE.md](CLAUDE.md) y [AGENTS.md](AGENTS.md).
- **Diseño y criterios UI/UX:** [docs/design/ui-ux-spec.md](docs/design/ui-ux-spec.md), [docs/design/tokens.json](docs/design/tokens.json) y [docs/design/prototype/](docs/design/prototype/).
- **Specs por issue:** [docs/spec-template.md](docs/spec-template.md).
