# PetShop — Online Pet Store

![Architecture](pets-architecture.png)

## Stack

| Área | Tecnología |
| --- | --- |
| **Server** | [NestJS 12](https://docs.nestjs.com) (TypeScript 6, según [ADR-0002](docs/adr/0002-migracion-nestjs-12.md)), **Prisma 8**, **PostgreSQL 17**, **Bun** |
| **Client** | **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4**, **TypeScript** estricto, **Bun** |
| **Infra & CI** | Docker / `docker compose`, GitHub Actions (imágenes en `ghcr.io` / GitHub Packages), Vercel (preview del client) |

> **Estado actual de `server/`:** corre sobre **NestJS 12 + TypeScript 6 + Prisma 8** gestionado con **Bun** (migración incremental completada en `ARQ-006`, `SRV-001` y `SRV-013`). Las decisiones de arquitectura están documentadas en [docs/adr/0001-autenticacion-client-server.md](docs/adr/0001-autenticacion-client-server.md) y [docs/adr/0002-migracion-nestjs-12.md](docs/adr/0002-migracion-nestjs-12.md).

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

## Desarrollo local

### Con Docker Compose (recomendado)

Levanta PostgreSQL 17 (`db`), Redis (`cache`), el server NestJS (`server`, aplicando automáticamente las migraciones de Prisma 8 al iniciar) y el client Next.js (`client`):

```bash
cp .env.example .env
docker compose up -d
```

> Si estás en un equipo con recursos limitados y necesitas reconstruir imágenes, hazlo de a un servicio por vez:
> `docker compose build server && docker compose build client`

Verificación rápida:

```bash
docker compose ps                         # db, cache, server y client deben quedar healthy
curl -fsS http://localhost:3001/health    # {"status":"ok"}
```

Servicios disponibles:
- **Client (Next.js):** `http://localhost:3000`
- **Server (NestJS API):** `http://localhost:3001/api/v1/...` (Swagger en `http://localhost:3001/doc`)
- **PostgreSQL 17:** `localhost:5432` (volumen nombrado `pgdata`)
- **Redis 7:** `localhost:6379` (volumen nombrado `redisdata`)

Para cargar datos de ejemplo en desarrollo (tipos de mascota, categorías, marcas, 32 productos activos con variantes y stock, cupones de prueba y roles RBAC base; idempotente y bloqueado en producción):

```bash
# Con Docker Compose
docker compose exec server bun run seed

# O directamente desde server/ (con PostgreSQL migrado y DATABASE_URL configurada)
cd server && bun run seed
```

Para detener y limpiar volúmenes locales:

```bash
docker compose down        # detiene los contenedores conservando los datos
docker compose down -v     # detiene y elimina los volúmenes locales (pgdata, redisdata)
```

### Sin Docker (ejecución directa con Bun)

#### Client (`client/`)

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

#### Server (`server/`)

```bash
cd server
cp .env.example .env
bun install
bunx prisma contract emit
bunx prisma db migrate
bun run start:dev
```

Otros comandos útiles en `server/`:

```bash
bun run lint
bun run test -- src/app.controller.spec.ts
bun run build
```

## Contrato de API (OpenAPI)

El contrato v1 entre `client/` y `server/` está versionado en [docs/api/openapi.yaml](docs/api/openapi.yaml) (OpenAPI 3.1):

- Todos los importes monetarios se representan como enteros en centavos (`integer`).
- Los errores de validación responden HTTP `422` con errores agrupados por campo (`ValidationErrorResponse`).
- Autenticación con JWT Bearer (`accessToken`), cookie `httpOnly` (`refresh_token`) y sesión de carrito invitado (`X-Cart-Session` / `cart_session`).

Para validarlo localmente (el mismo check que corre en CI):

```bash
bunx @redocly/cli lint docs/api/openapi.yaml
```

## Documentación y flujo de agentes

- **Contrato OpenAPI v1:** [docs/api/openapi.yaml](docs/api/openapi.yaml).
- **Guías y estándares:** [CLAUDE.md](CLAUDE.md) y [AGENTS.md](AGENTS.md).
- **Diseño y criterios UI/UX:** [docs/design/ui-ux-spec.md](docs/design/ui-ux-spec.md), [docs/design/tokens.json](docs/design/tokens.json) y [docs/design/prototype/](docs/design/prototype/).
- **Specs por issue:** [docs/spec-template.md](docs/spec-template.md).
