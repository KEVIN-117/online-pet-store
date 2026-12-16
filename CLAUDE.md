# PetShop: guía para agentes

Lee este archivo completo antes de escribir o revisar código. Si algo aquí contradice tu conocimiento previo, gana este archivo. NestJS 11 y 12 cambian APIs respecto de versiones anteriores: ante la duda, consulta https://docs.nestjs.com y la guía de migración https://docs.nestjs.com/migration-guide.

## Stack

| Área | Tecnología |
| --- | --- |
| Server | [NestJS](https://docs.nestjs.com) (TypeScript), Prisma, PostgreSQL, Jest, `bun` |
| Client | Next.js 16 (App Router), React 19, Tailwind, TypeScript estricto, `bun` |
| Infra | Docker / docker-compose, GitHub Actions (imágenes en GHCR), Vercel (preview del client) |

> **Estado actual:** `server/` usa NestJS 10. La migración a NestJS 12 (pasando por 11) está planificada en el milestone **Server**: ARQ-006 (ADR), SRV-001 (10 → 11) y SRV-013 (11 → 12). Hasta que cierre SRV-013, no agregues dependencias que fijen NestJS 10.

## Estructura

- `server/`: API en NestJS con Prisma. Un módulo por dominio en `server/src/<modulo>`; tests unitarios junto al código (`*.spec.ts`) y e2e en `server/test/` (`*.e2e-spec.ts`).
- `client/`: tienda en Next.js. Sigue la estructura modular descrita en `README.md` (`modules/products`, `modules/orders`, `modules/users`).
- `docs/design/`: referencia visual y funcional. **Antes de construir una pantalla, abre su prototipo** en `docs/design/prototype/` y usa los tokens de `docs/design/tokens.json`. Los criterios de aceptación por pantalla están en `docs/design/ui-ux-spec.md`.
- `docs/specs/`: una spec por issue (`<ID>.md`), escrita con `docs/spec-template.md`.

## Recursos del host: regla dura

- **Un comando pesado por vez.** Nunca lances dos builds o suites en paralelo.
- **Nunca la suite completa en local.** Solo los tests de lo que tocaste. La suite completa la corre GitHub Actions.
- Jest siempre con un archivo o `-t`; vitest y Playwright de a un archivo; `docker compose build` de a un servicio.

Un hook (`.claude/hooks/guard-heavy-commands.sh`) bloquea los comandos que rompen esta regla.

## Comandos

### Server (desde `server/`)

```bash
bun run start:dev                              # servidor local con recarga
bunx prisma migrate dev                        # aplica migraciones (PostgreSQL por DATABASE_URL)
bun run lint
bunx tsc --noEmit
bun run test -- src/cart/cart.service.spec.ts  # un archivo; -t "nombre" para un test
bun run test:e2e -- test/cart.e2e-spec.ts      # un archivo e2e
bun run build
```

### Client (desde `client/`)

```bash
bun run dev
bun run lint
bunx tsc --noEmit
bunx vitest run src/modules/<modulo>/<archivo>.test.tsx
bun run build                                 # solo antes de abrir PR
```

### CI

```bash
gh pr checks <n>
gh run list --branch <rama> --limit 5
gh run watch <run-id> --exit-status
gh run view <run-id> --log-failed
```

## Estándares por stack

### NestJS (server)

- Controllers delgados: validan la entrada, llaman a un servicio de dominio y devuelven la respuesta. La lógica de negocio (precios, stock, cupones, totales) vive en servicios testeables sin HTTP.
- Separación de contratos y lógica: todas las `interfaces` de un módulo viven en `src/modules/<modulo>/interfaces/*.interface.ts` (y las transversales en `src/core/interfaces/*.interface.ts`), nunca mezcladas al inicio de archivos con lógica de NestJS (`*.service.ts`, `*.dao.ts`, `*.guard.ts`, `*.mapper.ts`). Los tipos inferidos de Zod (`z.infer`) permanecen junto a su schema en `dto/*.dto.ts`.
- **Los precios y totales se calculan siempre en el server.** Nunca se confía en montos enviados por el cliente.
- Dinero en enteros (centavos) o decimal exacto; nunca `number` con decimales ni `Float` en Prisma.
- Descontar stock y crear el pedido en una sola transacción.
- Autorización con guards: un cliente solo ve y modifica sus propios carritos, direcciones y pedidos.
- Errores de validación con código 422 y mensajes por campo; 401 sin sesión, 403 sin permiso, 404 si no existe o no es visible.
- Validación con DTOs y `ValidationPipe` (`whitelist: true`).
- Tests: e2e con `@nestjs/testing` y supertest contra las rutas reales, más tests unitarios de los servicios de dominio.
- ESLint y Prettier limpios. Errores HTTP con las excepciones de Nest (`NotFoundException`, etc.), no `throw` de strings.

### Next.js / React (client)

- App Router con Server Components por defecto. `"use client"` solo en las hojas interactivas.
- Mutaciones con Server Actions + `useActionState`. **No** uses `useEffect` para traer datos.
- TypeScript `strict`, sin `any` ni `as` innecesarios. Valida las respuestas de la API.
- Estilos con los tokens de `docs/design/tokens.json` llevados a `tailwind.config.ts`; no inventes colores nuevos.
- Accesibilidad: elementos semánticos, `label` en inputs, foco visible, áreas táctiles de 44 px.
- No hagas `fetch` a servicios externos durante el build (rompe el prerender en Vercel).
- Tests: Vitest + Testing Library (comportamiento, no implementación) y Playwright para E2E.

## Definition of Ready

Un issue pasa a **Ready** (etiqueta `status:ready`) solo si:

1. Tiene un ID con prefijo de área en el título (`SRV-` server, `ARQ-` arquitectura, `WEB-` client) y está en su milestone.
2. Los criterios de aceptación usan Dado / Cuando / Entonces y cada uno se puede verificar con un test o un comando.
3. Si toca un endpoint o una vista protegida: nombra el rol o guard y un criterio de 401/403.
4. Tiene el fuera de alcance escrito.
5. No tiene dependencias abiertas, o están marcadas como `Bloqueado por #…` con `status:blocked`.
6. El tamaño es S o M. Un L se divide antes.

`/nuevo-issue` crea issues que cumplen esto. `/issue` se detiene si recibe uno que no lo cumple.

## Definition of Done

1. Hay tests nuevos que **fallaban antes** del cambio y pasan después.
2. Lint, formato y typecheck limpios en los archivos tocados.
3. Sin `TODO`, código comentado, `console.log` de depuración ni secretos.
4. Se verificó uno por uno cada criterio de aceptación de la spec.
5. PR pequeño, ligado a su issue (`SRV-xxx` / `#nnn`), con el título en Conventional Commits.

## Prohibido

<!-- Agrega una línea cada vez que corrijas el mismo error dos veces. Si se puede, conviértela en regla de linter. -->

- Decimales de punto flotante para dinero, precios calculados en el cliente, SQL concatenado (`$queryRawUnsafe` con entrada del usuario)
- `any` en TypeScript, `useEffect` para fetch, `fetch` a terceros durante el build
- Credenciales, URLs de entorno o claves en el código

## Flujo de agentes

1. **Arquitecto** (Opus): escribe la spec con `docs/spec-template.md`.
2. **senior-developer** (Sonnet): implementa con TDD.
3. **project-explorer** (Haiku): verifica tests puntuales y vigila la CI, un comando por vez.
4. **code-reviewer** (contexto limpio): revisa el diff contra la spec y este archivo.
5. **Arquitecto**: contrasta con los criterios de aceptación y decide el merge.
