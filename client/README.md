# PetShop Client

Aplicación web de **PetShop** construida con **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4**, **TypeScript** estricto y **Bun**.

## Desarrollo local

```bash
bun install
bun run dev
```

Abre [http://localhost:3000](http://localhost:3000) en el navegador. El punto de entrada principal está en `src/app/page.tsx` y las fuentes (`Geist` y `Geist Mono`) se cargan con `next/font/google` desde `src/app/layout.tsx`.

## Scripts disponibles

```bash
bun run dev           # Servidor de desarrollo con Turbopack
bun run api:generate  # Regenera src/api/generated/schema.d.ts desde ../docs/api/openapi.yaml
bun run lint          # ESLint (flat config en eslint.config.mjs)
bunx tsc --noEmit     # Verificación de tipos TypeScript
bunx vitest run <archivo>.test.ts  # Ejecuta un archivo de test puntual
bun run build         # Build de producción
bun run start         # Ejecuta el build de producción
```

## Cliente de API (`src/api`)

Los tipos de red se generan desde el contrato OpenAPI en `../docs/api/openapi.yaml` mediante `bun run api:generate` (no edites `src/api/generated/schema.d.ts` a mano).

- **URL base:** define `NEXT_PUBLIC_API_URL` (y opcionalmente `API_URL` en entorno servidor/Docker para red interna). Ver `.env.example`.
- **Errores tipados:** `src/api/errors.ts` mapea `401` (`UnauthorizedError`), `403` (`ForbiddenError`), `404` (`NotFoundError`) y `422` (`ValidationError` con `fieldErrors` por campo).
- **Recursos:** usa las funciones tipadas de `src/api` (`catalog`, `cart`, `orders`, `auth`, `newsletter`).

## Referencias

- Estándares y convenciones del frontend: [../CLAUDE.md](../CLAUDE.md) y [../AGENTS.md](../AGENTS.md).
- Diseño, tokens y criterios por pantalla: [../docs/design/ui-ux-spec.md](../docs/design/ui-ux-spec.md) y [../docs/design/tokens.json](../docs/design/tokens.json).
