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
bun run lint          # ESLint (flat config en eslint.config.mjs)
bunx tsc --noEmit     # Verificación de tipos TypeScript
bun run build         # Build de producción
bun run start         # Ejecuta el build de producción
```

## Referencias

- Estándares y convenciones del frontend: [../CLAUDE.md](../CLAUDE.md) y [../AGENTS.md](../AGENTS.md).
- Diseño, tokens y criterios por pantalla: [../docs/design/ui-ux-spec.md](../docs/design/ui-ux-spec.md) y [../docs/design/tokens.json](../docs/design/tokens.json).
