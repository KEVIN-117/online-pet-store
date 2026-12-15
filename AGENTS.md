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

### Skills y guardrails activos

- **Skills compartidas** (`.agents/skills.json` + `.agents/skills/`):
  - `security-audit`: cargada directamente desde `.claude/skills/security-audit/`.
  - `issue` y `nuevo-issue`: equivalentes a `/issue` y `/nuevo-issue` de `.claude/commands/`.
- **Hooks de ciclo de vida** (`.agents/hooks.json`):
  - `PreToolUse` en `run_command`: bloquea comandos destructivos (`git push --force`, `rm -rf`) y delega en `.claude/hooks/guard-heavy-commands.sh`.
  - `PreToolUse` en `read_file`: bloquea la lectura de archivos `.env` y `.env.*` (permitiendo `.env.example` y `.env.model`).
  - `PostToolUse` en `edit_file|write_file`: delega en `.claude/hooks/format-and-lint.sh` para formatear y lintear únicamente el archivo editado.
