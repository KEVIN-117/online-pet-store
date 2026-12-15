# PetShop: guía para agentes

Lee este archivo completo antes de escribir o revisar código. Si algo aquí contradice tu conocimiento previo, gana este archivo: Laravel Go es reciente y muchas APIs no están en tu entrenamiento. Ante la duda, consulta la documentación en https://laravel.com/go/docs.

## Stack

| Área | Tecnología |
| --- | --- |
| Server | Go 1.27+, [Laravel Go](https://laravel.com/go) (router sobre `net/http`, modelos como structs, migraciones, auth, queues), PostgreSQL |
| Client | Next.js 16 (App Router), React 19, Tailwind, TypeScript estricto, `bun` |
| Infra | Docker / docker-compose, GitHub Actions (imágenes en GHCR), Vercel (preview del client) |

> **Estado actual:** `server/` todavía contiene el prototipo en NestJS. La migración a Laravel Go está planificada en el milestone **Server** (issues `SRV-*`). Hasta que termine, no agregues código nuevo al servidor NestJS.

## Estructura

- `server/`: API en Go con Laravel Go. Tests de aplicación en `server/tests/feature` (paquete `feature_test`).
- `client/`: tienda en Next.js. Sigue la estructura modular descrita en `README.md` (`modules/products`, `modules/orders`, `modules/users`).
- `docs/design/`: referencia visual y funcional. **Antes de construir una pantalla, abre su prototipo** en `docs/design/prototype/` y usa los tokens de `docs/design/tokens.json`. Los criterios de aceptación por pantalla están en `docs/design/ui-ux-spec.md`.
- `docs/specs/`: una spec por issue (`<ID>.md`), escrita con `docs/spec-template.md`.

## Recursos del host: regla dura

- **Un comando pesado por vez.** Nunca lances dos builds o suites en paralelo.
- **Nunca la suite completa en local.** Solo los tests de lo que tocaste. La suite completa la corre GitHub Actions.
- `go test` siempre con paquete y `-run`; vitest y Playwright de a un archivo; `docker compose build` de a un servicio.

Un hook (`.claude/hooks/guard-heavy-commands.sh`) bloquea los comandos que rompen esta regla.

## Comandos

### Server (desde `server/`)

```bash
laravel dev                                    # servidor local en http://127.0.0.1:8000
laravel migrate                                # aplica migraciones (PostgreSQL por DATABASE_URL)
laravel route:list
go vet ./internal/<paquete>
go test ./tests/feature -run TestCarrito       # un test o grupo; cada test usa su propia BD (RefreshDatabase)
go build -o app .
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

### Go / Laravel Go (server)

- Handlers delgados: validan la entrada, llaman a un servicio de dominio y devuelven la respuesta. La lógica de negocio (precios, stock, cupones, totales) vive en servicios testeables sin HTTP.
- **Los precios y totales se calculan siempre en el server.** Nunca se confía en montos enviados por el cliente.
- Dinero en enteros (centavos) o decimal exacto; nunca `float64`.
- Descontar stock y crear el pedido en una sola transacción.
- Autorización con policies: un cliente solo ve y modifica sus propios carritos, direcciones y pedidos.
- Errores de validación con código 422 y mensajes por campo; 401 sin sesión, 403 sin permiso, 404 si no existe o no es visible.
- Tests: feature tests con `tests.New(t)` contra las rutas reales, más tests unitarios de los servicios de dominio.
- `gofmt` y `go vet` limpios. Errores envueltos con `%w`; nada de `panic` para flujo normal.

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
3. Si toca un endpoint o una vista protegida: nombra el rol o policy y un criterio de 401/403.
4. Tiene el fuera de alcance escrito.
5. No tiene dependencias abiertas, o están marcadas como `Bloqueado por #…` con `status:blocked`.
6. El tamaño es S o M. Un L se divide antes.

`/nuevo-issue` crea issues que cumplen esto. `/issue` se detiene si recibe uno que no lo cumple.

## Definition of Done

1. Hay tests nuevos que **fallaban antes** del cambio y pasan después.
2. Lint, formato y typecheck limpios en los archivos tocados.
3. Sin `TODO`, código comentado, `console.log`, `fmt.Println` de depuración ni secretos.
4. Se verificó uno por uno cada criterio de aceptación de la spec.
5. PR pequeño, ligado a su issue (`SRV-xxx` / `#nnn`), con el título en Conventional Commits.

## Prohibido

<!-- Agrega una línea cada vez que corrijas el mismo error dos veces. Si se puede, conviértela en regla de linter. -->

- `float64` para dinero, precios calculados en el cliente, SQL concatenado
- Código nuevo en el servidor NestJS heredado
- `any` en TypeScript, `useEffect` para fetch, `fetch` a terceros durante el build
- Credenciales, URLs de entorno o claves en el código

## Flujo de agentes

1. **Arquitecto** (Opus): escribe la spec con `docs/spec-template.md`.
2. **senior-developer** (Sonnet): implementa con TDD.
3. **project-explorer** (Haiku): verifica tests puntuales y vigila la CI, un comando por vez.
4. **code-reviewer** (contexto limpio): revisa el diff contra la spec y este archivo.
5. **Arquitecto**: contrasta con los criterios de aceptación y decide el merge.
