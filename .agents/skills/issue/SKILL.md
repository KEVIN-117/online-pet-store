---
name: issue
description: >-
  Ejecuta el ciclo completo de un issue de PetShop (spec, rama vinculada,
  implementación TDD, tests puntuales, PR con Conventional Commits, vigilancia
  de CI y code review). Úsala cuando el usuario pida trabajar un issue por ID
  (por ejemplo SRV-003, WEB-001, ARQ-002).
---

# Ciclo completo de un issue (Antigravity / Gemini)

Sigue exactamente el procedimiento definido en `.claude/commands/issue.md` (única fuente de verdad):

1. **Lee `.claude/commands/issue.md`** completo antes de empezar.
2. Reemplaza `$ARGUMENTS` por el ID del issue indicado por el usuario (ej. `SRV-003`).
3. Para delegar en `project-explorer`, `senior-developer` y `code-reviewer`, aplica el mapeo de subagentes definido en `AGENTS.md` usando los prompts de `.claude/agents/`.
4. Respeta los puntos de parada obligatorios:
   - Si el issue no cumple la Definition of Ready de `CLAUDE.md`, detente e indica qué falta.
   - Después de escribir `docs/specs/<ID>.md`, detente y espera aprobación explícita del usuario.
   - Al terminar el review, entrega el checklist de criterios de aceptación y el veredicto sin hacer merge.
