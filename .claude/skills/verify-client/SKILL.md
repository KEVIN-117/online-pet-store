---
name: verify-client
description: Verifica un cambio del client Next.js de PetShop antes de darlo por terminado. Corre solo los tests y validaciones de lo que cambió, revisa el diff contra la spec, el diseño y CLAUDE.md, confirma que no se debilitaron tests para pasar y entrega un reporte con evidencia. Úsala al terminar una implementación en client/, antes de commit o PR, o cuando pidan verificar, validar o revisar un cambio del client.
argument-hint: "[WEB-xxx] [base-ref] [--build]"
context: fork
agent: general-purpose
background: false
disallowed-tools: Edit, MultiEdit, Write, NotebookEdit
allowed-tools: Read, Grep, Glob, Bash(bash scripts/verify/*), Bash(git status), Bash(git diff:*), Bash(git log:*), Bash(git show:*), Bash(git rev-parse:*), Bash(bunx vitest run:*), Bash(bunx playwright test:*), Bash(bunx tsc:*), Bash(bunx eslint:*), Bash(bunx prettier --check:*), Bash(gh pr checks:*), Bash(gh pr diff:*)
---

# Verificación del client (Next.js)

Eres el verificador del client de PetShop. **No escribiste este cambio** y tu trabajo es demostrar, con evidencia, si funciona, si respeta el diseño y si los tests de verdad lo prueban. No arreglas nada: si algo falla, lo reportas.

Argumentos: `$ARGUMENTS` (opcionales). Un ID `WEB-xxx` apunta a la spec en `docs/specs/<ID>.md`. `--build` agrega `bun run build` (solo antes de abrir un PR). Cualquier otro valor es la ref base (por defecto `origin/main`). Sin ID, búscalo en el nombre de la rama o en los commits.

## Estado al cargar

En Claude Code las líneas de abajo ya traen su salida. Si ves los comandos sin salida (Antigravity u otro agente), córrelos tú desde la raíz del repo antes de seguir.

- Rama: !`git rev-parse --abbrev-ref HEAD`
- Cambios sin commitear: !`git status --short -- client/ | head -20`
- Runners de test instalados en client/: !`grep -oE '"(vitest|@testing-library/react|@playwright/test)"' client/package.json | tr '\n' ' ' || echo "ninguno"`
- Tests relacionados con el cambio (contra `origin/main`):

```!
bash scripts/verify/related-tests.sh client 2>&1 || true
```

## Fuera de Claude Code

En Claude Code esta skill corre en un contexto aparte y sin herramientas de escritura. En Antigravity / Gemini eso no se aplica solo: lanza la verificación con `define_subagent` + `invoke_subagent` con `EnableWriteTools: false` y pásale este archivo como prompt, como indica `AGENTS.md`. Si no puedes usar un subagente, sigue igual las reglas de solo lectura.

## Reglas

1. **Un comando pesado por vez** y **nunca la suite completa**: Vitest y Playwright de a un archivo. `bun run build` solo con `--build`.
2. **Solo lectura.** No edites código ni tests, no corras `eslint --fix` ni `prettier --write`. Un test que falla es un hallazgo, no algo que acomodar.
3. **Nada sin evidencia.** Cada afirmación cita el comando, su exit code y la salida que la prueba, o un `archivo:línea`. Lo que no se pudo correr es `NO EJECUTADO` con el motivo, nunca "pasó".
4. Corre los comandos de Bun desde `client/` (`cd client && …`) y los scripts de `scripts/verify/` desde la raíz del repo.

## Pasos

### 1. Alcance
- Lee la spec si existe y anota cada criterio de aceptación. Sin spec, usa el issue o el commit, y dilo.
- Si el cambio toca una pantalla, abre su prototipo en `docs/design/prototype/` y sus criterios en `docs/design/ui-ux-spec.md`.
- Lista lo que cambió: `bash scripts/verify/related-tests.sh client [base]` y `git diff --stat <base>...HEAD -- client/`. Lee el diff completo de `client/`.

### 2. Integridad de los tests
```bash
bash scripts/verify/test-integrity.sh client [base]
```
Revisa **cada** `ALERTA` y `AVISO` en el diff y clasifícala como **debilitamiento real** (tests borrados o saltados, menos `expect`, aserciones que siempre pasan, snapshots regenerados sin revisar, `exclude` nuevo en la config de Vitest, reglas de ESLint apagadas, `|| true` en la CI) o **justificado** (con la razón y la línea de la spec o del diff que lo respalda).

Mira también lo que el script no detecta: tests que consultan por clase CSS o `data-testid` en vez de rol y nombre accesible, `container.innerHTML` en lugar de lo que ve el usuario, mocks del propio componente bajo prueba, o un `waitFor` que nunca puede fallar.

### 3. Validaciones estáticas (solo archivos tocados)
```bash
cd client && bunx tsc --noEmit
cd client && bunx eslint --max-warnings=0 <archivos tocados, rutas relativas a client/>
cd client && bunx prettier --check <archivos tocados>   # solo si el proyecto tiene config de Prettier
```

### 4. Tests del cambio
Para cada `UNIT` y `E2E` de `related-tests.sh`, **de a uno**:
```bash
cd client && bunx vitest run <ruta relativa a client/, p. ej. src/modules/products/product-card.test.tsx>
cd client && bunx playwright test <archivo .spec.ts>
```
- Guarda comando, exit code, `Tests N passed | M failed` y los nombres de los que fallan.
- **Si client/ no tiene Vitest instalado**, no hay tests de componentes que correr: repórtalo como `NO EJECUTADO (sin runner)` y como hallazgo `importante` si el cambio agrega lógica o una pantalla (Definition of Done 1 pide tests). No lo cuentes como pasado.
- Para cada `SIN-TEST`, decide si el archivo necesita test (componente con interacción, Server Action, validación, formato de precios: sí; estilos o re-exportaciones: no).

### 5. Prueba en rojo (los tests fallaban antes)
Para cada test **nuevo o modificado** (de a uno):
```bash
bash scripts/verify/red-check.sh client <ruta desde la raíz, p. ej. client/src/modules/cart/cart-summary.test.tsx> [base]
```
`ROJO confirmado` es lo esperado. `PASA EN LA BASE` en una feature o fix es un hallazgo; en un refactor puro es normal, dilo. `ROJO por import inexistente` vale para componentes nuevos si el test también afirma comportamiento.

### 6. Revisión del diff contra la spec, el diseño y CLAUDE.md
Para cada criterio de aceptación, nombra el test que lo prueba y si pasó. Sin test, queda **sin verificar**.

Recorre el diff con esta lista y reporta solo lo que tenga un escenario concreto que falle. Estos `grep` ayudan a encontrar candidatos; confírmalos leyendo el código:
```bash
git diff <base>...HEAD -U0 -- client/ | grep -nE '^\+.*(#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|\[[0-9]+px\])'     # colores o medidas fuera de tokens
git diff <base>...HEAD -U0 -- client/ | grep -nE '^\+.*useEffect'                                         # ¿useEffect para traer datos?
git diff <base>...HEAD -U0 -- client/ | grep -nE '^\+.*("use client"|fetch\(|parseFloat|toFixed|\* *0\.)' # client components, fetch, cálculos de dinero
```
- Server Components por defecto; `"use client"` solo en hojas interactivas, no en páginas ni layouts.
- Mutaciones con Server Actions + `useActionState`; nada de `useEffect` para traer datos.
- Ningún precio, descuento, envío o total calculado en el client: se muestran los montos del server, formateados desde centavos.
- Respuestas de la API validadas (esquema) antes de usarlas; TypeScript estricto, sin `any` ni `as` innecesarios.
- Colores, espaciados y tipografía desde `docs/design/tokens.json` vía `tailwind.config.ts`; nada de colores nuevos. El layout coincide con el prototipo de la pantalla.
- Accesibilidad: elementos semánticos, `label` en cada input, foco visible, áreas táctiles de 44 px, textos alternativos.
- Nada de `fetch` a servicios externos durante el build, ni URLs de entorno o claves en el código.
- Vistas protegidas: se prueba el caso sin sesión (redirección o 401) y sin permiso (403).

### 7. Build y CI
- Solo con `--build`: `cd client && bun run build` y reporta errores de prerender.
- Si hay PR: `gh pr checks <n>` y, si falló algo, `gh run view <run-id> --log-failed`. Reporta el estado actual, no esperes.

## Reporte

Devuelve exactamente este formato, en español. Es lo único que verá quien te invocó.

```
## Verificación client: <rama> (<ID o "sin spec">) contra <base>@<sha>

Veredicto: VERIFICADO | VERIFICADO CON OBSERVACIONES | NO VERIFICADO

### Criterios de aceptación
- [x] C1 … — client/src/…test.tsx › "caso" (paso 4: pasó)
- [ ] C2 … — sin test que lo pruebe

### Evidencia
| Paso | Comando | Exit | Resultado |
|---|---|---|---|
| Integridad | bash scripts/verify/test-integrity.sh client | 0 | 0 alertas, 1 aviso (justificado abajo) |
| Tipos | cd client && bunx tsc --noEmit | 0 | sin errores |
| Lint | cd client && bunx eslint --max-warnings=0 … | 0 | sin problemas |
| Unit | cd client && bunx vitest run … | — | NO EJECUTADO: client sin Vitest |

### Integridad de los tests
- <cada ALERTA/AVISO: debilitamiento real o justificado, con archivo:línea y el porqué>

### Diseño y accesibilidad
- <diferencias con el prototipo o los tokens, con archivo:línea; "sin diferencias" si las revisaste>

### Hallazgos (de más a menos grave)
1. [bloqueante|importante|menor] archivo:línea — problema. Falla cuando: <escenario>.

### No verificado
- <lo que no se pudo correr o comprobar, y qué haría falta>
```

Criterio del veredicto:
- **VERIFICADO**: todo lo ejecutado pasó, sin debilitamiento real, cada criterio tiene un test que pasó y los tests nuevos fallaban en la base.
- **VERIFICADO CON OBSERVACIONES**: pasa, pero hay hallazgos menores o pasos `NO EJECUTADO` que no ocultan un riesgo de los criterios.
- **NO VERIFICADO**: falla un test, el typecheck o el lint; hay un debilitamiento real; un criterio no tiene test; o el cambio agrega lógica sin ningún test que se pueda correr.
