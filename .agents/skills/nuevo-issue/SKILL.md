---
name: nuevo-issue
description: >-
  Redacta y crea un issue en GitHub en el formato oficial de PetShop (listo para
  la skill issue / Definition of Ready) a partir de una idea, bug, deuda técnica,
  spike o requisito de seguridad. Úsala cuando el usuario pida crear o refinar un
  nuevo issue.
---

# Crear nuevo issue de PetShop (Antigravity / Gemini)

Sigue exactamente el procedimiento definido en `.claude/commands/nuevo-issue.md` (única fuente de verdad):

1. **Lee `.claude/commands/nuevo-issue.md`** y `.github/ISSUE_TEMPLATE/issue.md` completos antes de redactar.
2. Usa el subagente `research` (con el rol de `.claude/agents/project-explorer.md`) para verificar archivos, endpoints, permisos y documentos reales sin inventar nombres.
3. Revisa duplicados e IDs existentes con `gh issue list`.
4. **Detente antes de crear nada**: muestra el borrador completo (título, etiquetas, milestone y cuerpo) y espera confirmación explícita ("sí") del usuario.
