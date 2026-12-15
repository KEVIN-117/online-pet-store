# PetShop — Online Pet Store

![Architecture](pets-architecture.png)

## Stack

| Área | Tecnología |
| --- | --- |
| **Server** | **Go 1.27+**, [Laravel Go](https://laravel.com/go) (router sobre `net/http`, modelos como structs, migraciones, auth, queues), **PostgreSQL** |
| **Client** | **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4**, **TypeScript** estricto, **Bun** |
| **Infra & CI** | Docker / `docker-compose`, GitHub Actions (imágenes en `ghcr.io` / GitHub Packages), Vercel (preview del client) |

> **Estado actual de `server/`:** todavía contiene el prototipo heredado en NestJS (ahora gestionado con Bun). La migración a **Laravel Go** está planificada en el milestone **Server** (issues `SRV-*`). No se agrega código nuevo al servidor NestJS.

## Estructura del repositorio

```text
online-pet-store/
├── client/                  # Tienda en Next.js 16 + React 19 (Bun)
│   └── src/
│       ├── app/             # App Router (Server Components por defecto)
│       ├── modules/         # Módulos de dominio (products, orders, users)
│       ├── components/      # Componentes reutilizables de UI
│       └── lib/             # Utilidades compartidas
├── server/                  # API backend (migración planificada a Laravel Go)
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

> Mientras siga activo el prototipo heredado en NestJS:
```bash
cd server
bun install
bun run start:dev
```

> Una vez migrado a Laravel Go (`SRV-*`):
```bash
cd server
laravel dev
laravel migrate
```

## Documentación y flujo de agentes

- **Guías y estándares:** [CLAUDE.md](CLAUDE.md) y [AGENTS.md](AGENTS.md).
- **Diseño y criterios UI/UX:** [docs/design/ui-ux-spec.md](docs/design/ui-ux-spec.md), [docs/design/tokens.json](docs/design/tokens.json) y [docs/design/prototype/](docs/design/prototype/).
- **Specs por issue:** [docs/spec-template.md](docs/spec-template.md).
