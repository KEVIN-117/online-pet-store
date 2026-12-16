# PetShop — Guía para agentes (Antigravity / Gemini)

Esta configuración reutiliza `CLAUDE.md` como única fuente de verdad del proyecto y añade el mapeo nativo para **Antigravity / modelos Google Gemini**.

@[CLAUDE.md](CLAUDE.md)

## Adaptación para Antigravity / Gemini

### Roles y subagentes

Cuando el flujo de `CLAUDE.md` o una skill indique delegar en un agente especializado, lee su definición original en `.claude/agents/` y lánzalo con `define_subagent` + `invoke_subagent` (o `research` para exploración de solo lectura):

| Rol en `CLAUDE.md` | Prompt fuente (sin duplicar) | Subagente / Modelo recomendado |
| --- | --- | --- |
| **Arquitecto** (specs, criterios, veredicto) | Contexto principal | Agente principal (`inherit` / `pro`) |
| **senior-developer** (implementación TDD) | `.claude/agents/senior-developer.md` | `define_subagent` (`EnableWriteTools: true`, modelo `inherit`) |
| **project-explorer** (ubicación de código, tests puntuales, CI) | `.claude/agents/project-explorer.md` | `research` para exploración; `define_subagent` (`EnableWriteTools: true`, modelo `flash`) para correr tests puntuales y vigilar CI |
| **code-reviewer** (revisión de diff en contexto limpio) | `.claude/agents/code-reviewer.md` | `define_subagent` (`EnableWriteTools: false`, modelo `inherit` o `pro`) |
| **verificador** (skills `verify-server` / `verify-client`) | `.claude/skills/verify-server/SKILL.md` o `.claude/skills/verify-client/SKILL.md` | `define_subagent` (`EnableWriteTools: false`, modelo `inherit` o `pro`). Solo lee y corre comandos; nunca edita |

### Skills y guardrails activos

- **Skills compartidas** (`.agents/skills.json` + `.agents/skills/`):
  - `security-audit`: cargada directamente desde `.claude/skills/security-audit/`.
  - `issue` y `nuevo-issue`: equivalentes a `/issue` y `/nuevo-issue` de `.claude/commands/`.
  - `verify-server` y `verify-client`: cargadas desde `.claude/skills/`. Úsalas al terminar un cambio en `server/` o `client/`, antes de commit o PR. Antigravity ignora los campos propios de Claude Code (`context: fork`, `allowed-tools`, `disallowed-tools`) y no ejecuta las líneas `` !`comando` ``: corre tú esos comandos y lanza la verificación en un subagente sin escritura (tabla de arriba).
- **Hooks de ciclo de vida** (`.agents/hooks.json`):
  - `PreToolUse` en `run_command`: bloquea comandos destructivos (`git push --force`, `rm -rf`) y delega en `.claude/hooks/guard-heavy-commands.sh`.
  - `PreToolUse` en `read_file`: bloquea la lectura de archivos `.env` y `.env.*` (permitiendo `.env.example` y `.env.model`).
  - `PostToolUse` en `edit_file|write_file`: delega en `.claude/hooks/format-and-lint.sh` para formatear y lintear únicamente el archivo editado.
  - `Stop`: delega en `.claude/hooks/verify-integrity-on-stop.sh`. Si el diff de la rama tiene alertas de tests debilitados (`scripts/verify/test-integrity.sh`), responde `{"decision":"continue"}` con las alertas para que el agente las corrija o las justifique. Bloquea una vez por conjunto de alertas y respeta `continuationActive` para no entrar en bucle.
- **CI**: el job `Test integrity` (`.github/workflows/test-integrity.yml`) corre el mismo chequeo en cada PR, sin importar qué agente escribió el cambio.
