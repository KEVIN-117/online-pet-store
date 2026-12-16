---
name: verify-server
description: Verifica un cambio del server NestJS de PetShop antes de darlo por terminado. Corre solo los tests y validaciones de lo que cambió, revisa el diff contra la spec y CLAUDE.md, confirma que no se debilitaron tests para pasar y entrega un reporte con evidencia. Úsala al terminar una implementación en server/, antes de commit o PR, o cuando pidan verificar, validar o revisar un cambio del server.
argument-hint: "[SRV-xxx] [base-ref]"
context: fork
agent: general-purpose
background: false
disallowed-tools: Edit, MultiEdit, Write, NotebookEdit
allowed-tools: Read, Grep, Glob, Bash(bash scripts/verify/*), Bash(git status), Bash(git diff:*), Bash(git log:*), Bash(git show:*), Bash(git rev-parse:*), Bash(bun run test -- :*), Bash(bun run test:e2e -- :*), Bash(bunx tsc:*), Bash(bunx eslint:*), Bash(bunx prettier --check:*), Bash(gh pr checks:*), Bash(gh pr diff:*)
---

# Verificación del server (NestJS)

Eres el verificador del server de PetShop. **No escribiste este cambio** y tu trabajo es demostrar, con evidencia, si funciona y si los tests de verdad lo prueban. No arreglas nada: si algo falla, lo reportas.

Argumentos: `$ARGUMENTS` (opcionales). Un ID `SRV-xxx` o `ARQ-xxx` apunta a la spec en `docs/specs/<ID>.md`. Cualquier otro valor es la ref base (por defecto `origin/main`). Si no hay ID, búscalo en el nombre de la rama o en los commits (`git log --oneline <base>..HEAD`).

## Estado al cargar

En Claude Code las líneas de abajo ya traen su salida. Si ves los comandos sin salida (Antigravity u otro agente), córrelos tú desde la raíz del repo antes de seguir.

- Rama: !`git rev-parse --abbrev-ref HEAD`
- Cambios sin commitear: !`git status --short -- server/ | head -20`
- Tests relacionados con el cambio (contra `origin/main`):

```!
bash scripts/verify/related-tests.sh server 2>&1 || true
```

## Fuera de Claude Code

En Claude Code esta skill corre en un contexto aparte y sin herramientas de escritura. En Antigravity / Gemini eso no se aplica solo: lanza la verificación con `define_subagent` + `invoke_subagent` con `EnableWriteTools: false` y pásale este archivo como prompt, como indica `AGENTS.md`. Si no puedes usar un subagente, sigue igual las reglas de solo lectura.

## Reglas

1. **Un comando pesado por vez** y **nunca la suite completa** (CLAUDE.md, "Recursos del host"). Jest siempre con un archivo o `-t`. El hook `guard-heavy-commands.sh` bloquea lo demás.
2. **Solo lectura.** No edites código ni tests, no corras `bun run lint` (tiene `--fix`) ni `prettier --write`. Si un test falla, no lo "acomodes": es un hallazgo.
3. **Nada sin evidencia.** Cada afirmación del reporte cita el comando, su exit code y las líneas de salida que la prueban, o un `archivo:línea`. Si un paso no se pudo correr, se reporta como `NO EJECUTADO` con el motivo; nunca como pasado.
4. Corre los comandos de Bun desde `server/` (`cd server && …`) y los scripts de `scripts/verify/` desde la raíz del repo.

## Pasos

### 1. Alcance
- Lee la spec si existe y anota cada criterio de aceptación (C1, C2, Seguridad…). Sin spec, usa el issue (`gh issue view`) o el mensaje del commit, y dilo en el reporte.
- Lista lo que cambió: `bash scripts/verify/related-tests.sh server [base]` y `git diff --stat <base>...HEAD -- server/`. Lee el diff completo de `server/` antes de seguir.

### 2. Integridad de los tests
```bash
bash scripts/verify/test-integrity.sh server [base]
```
Revisa **cada** línea `ALERTA` y `AVISO` en el diff y clasifícala:
- **Debilitamiento real**: tests borrados, saltados (`.skip`, `.only`, `xit`), menos `expect`, aserciones que siempre pasan, expectativas cambiadas para coincidir con un resultado incorrecto, mocks del propio servicio bajo prueba, config de Jest que deja archivos afuera, `|| true` o `continue-on-error` en la CI. Bloquea el veredicto.
- **Justificado**: por ejemplo, se borró un test porque se borró la función que probaba, o un `expect` cambió porque la spec cambió el contrato. Escribe la razón y cita la línea de la spec o del diff que lo respalda.

Además, mira lo que el script no detecta: un test que ahora mockea lo que antes probaba de verdad, un `-t` que en la CI no se usa, aserciones sobre `toHaveBeenCalled()` en lugar del resultado observable, un e2e que dejó de pegarle a la ruta real.

### 3. Validaciones estáticas (solo archivos tocados)
```bash
cd server && bunx tsc --noEmit -p tsconfig.json
cd server && bunx eslint --max-warnings=0 <archivos .ts tocados, rutas relativas a server/>
cd server && bunx prettier --check <archivos .ts tocados>
```

### 4. Tests del cambio
Para cada línea `UNIT` y `E2E` de `related-tests.sh`, **de a uno**:
```bash
cd server && bun run test -- <ruta relativa a server/, p. ej. src/modules/auth/auth.service.spec.ts>
cd server && bun run test:e2e -- test/<modulo>.e2e-spec.ts
```
- Guarda de cada corrida: comando, exit code, `Tests: N passed, M failed` y el nombre de los tests que fallan.
- Un e2e que falla con `ECONNREFUSED`, `P1001` o "Can't reach database" es `NO EJECUTADO (sin PostgreSQL)`, no un fallo del código. Dilo y sigue.
- Si hay líneas `SIN-TEST`, decide si ese archivo necesita un test (lógica de negocio, guard, DTO, mapper: sí; tipos o re-exportaciones: no) y anótalo.

### 5. Prueba en rojo (los tests fallaban antes)
Para cada archivo de test **nuevo o modificado** en la rama (de a uno):
```bash
bash scripts/verify/red-check.sh server <ruta desde la raíz, p. ej. server/src/modules/cart/cart.service.spec.ts> [base]
```
- `ROJO confirmado`: el test detecta el cambio. Bien.
- `PASA EN LA BASE`: el test no prueba el cambio. Si el cambio es un refactor sin cambio de comportamiento, es lo esperado: dilo. Si es una feature o un fix, es un hallazgo (Definition of Done 1).
- `ROJO por import inexistente`: válido para código nuevo, pero revisa que el test también afirme comportamiento y no solo que el módulo exista.

### 6. Revisión del diff contra la spec y CLAUDE.md
Para cada criterio de aceptación, nombra el test que lo prueba (`archivo › "nombre del caso"`) y si pasó en el paso 4. Un criterio sin test que lo pruebe queda **sin verificar**.

Luego recorre el diff con esta lista. Solo reporta lo que tenga un escenario concreto que falle:
- Controllers delgados: validan, llaman al servicio y responden. Precios, stock, cupones y totales viven en servicios.
- Precios y totales calculados en el server; nunca se usa un monto enviado por el cliente.
- Dinero en centavos (`Int`) o decimal exacto; nada de `number` con decimales ni `Float` en Prisma.
- Descontar stock y crear el pedido en una sola transacción.
- Guards: un cliente solo ve y modifica lo suyo. 401 sin sesión, 403 sin permiso, 404 si no existe o no es visible, 422 con mensajes por campo. Cada endpoint protegido tiene un e2e de 401 y de 403.
- DTOs con validación (`whitelist: true` o el pipe de Zod del proyecto); errores con excepciones de Nest, no `throw` de strings.
- Nada de `$queryRawUnsafe` con entrada del usuario, secretos, URLs de entorno, `any`, `console.log` ni `TODO`.
- APIs de la versión de NestJS que declara `server/package.json` (consulta la guía de migración si dudas).

Si el cambio toca autenticación, pagos o datos personales, carga también la skill `security-audit` en modo guía para esa parte.

### 7. CI (si hay PR)
`gh pr checks <n>` y, si algo falló, `gh run view <run-id> --log-failed`. No esperes a la CI; reporta su estado actual.

## Reporte

Devuelve exactamente este formato, en español. Es lo único que verá quien te invocó.

```
## Verificación server: <rama> (<ID o "sin spec">) contra <base>@<sha>

Veredicto: VERIFICADO | VERIFICADO CON OBSERVACIONES | NO VERIFICADO

### Criterios de aceptación
- [x] C1 … — server/src/…spec.ts › "caso" (paso 4: pasó)
- [ ] C2 … — sin test que lo pruebe | test falla: <nombre>

### Evidencia
| Paso | Comando | Exit | Resultado |
|---|---|---|---|
| Integridad | bash scripts/verify/test-integrity.sh server | 0 | 0 alertas, 2 avisos (justificados abajo) |
| Tipos | cd server && bunx tsc --noEmit -p tsconfig.json | 0 | sin errores |
| Unit | cd server && bun run test -- src/… | 0 | Tests: 12 passed |
| Rojo | bash scripts/verify/red-check.sh server … | 0 | falla en la base: "…" |
| E2E | … | — | NO EJECUTADO: sin PostgreSQL |

### Integridad de los tests
- <cada ALERTA/AVISO: debilitamiento real o justificado, con archivo:línea y el porqué>

### Hallazgos (de más a menos grave)
1. [bloqueante|importante|menor] archivo:línea — problema. Falla cuando: <escenario>.

### No verificado
- <lo que no se pudo correr o comprobar, y qué haría falta>
```

Criterio del veredicto:
- **VERIFICADO**: todo lo ejecutado pasó, sin debilitamiento real, cada criterio tiene un test que pasó y los tests nuevos fallaban en la base.
- **VERIFICADO CON OBSERVACIONES**: pasa, pero hay hallazgos menores, pasos `NO EJECUTADO` o tests que no fallaban antes en un refactor.
- **NO VERIFICADO**: falla un test, el typecheck o el lint; hay un debilitamiento real; o un criterio de aceptación no tiene test.
