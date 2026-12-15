---
description: Ciclo completo de un issue con los tres agentes
argument-hint: <ID del issue, ej. SRV-003>
---

Trabaja el issue $ARGUMENTS siguiendo el "Flujo de agentes" de CLAUDE.md.
Usa gh para todo lo de GitHub (issues, ramas vinculadas, PR, CI, review) y git solo para commit y push.

1. Busca el issue: `gh issue list --search "$ARGUMENTS in:title" --state open`
   y léelo con `gh issue view <número>`. Usa project-explorer para ubicar el código afectado.
2. Escribe la spec en docs/specs/$ARGUMENTS.md con docs/spec-template.md.
   DETENTE y espera mi aprobación.
3. Crea la rama vinculada: `gh issue develop <número> --name feature/$ARGUMENTS --checkout`.
   Usa senior-developer para implementar la spec.
4. Usa project-explorer para correr los tests de la spec, de a uno.
5. Commit y push con git. Para el PR:
   1. Lee `.github/pull_request_template.md` y complétalo en `/tmp/pr-$ARGUMENTS.md`.
      - Conserva todas las secciones y su orden; si una no aplica, escribe "N/A".
      - Usa solo evidencia real: los comandos y resultados que reportó project-explorer
        y los criterios de aceptación de docs/specs/$ARGUMENTS.md. No inventes resultados.
      - Incluye `Closes #<número>`.
   2. `gh pr create --title "<tipo>(<alcance>): <título> (<ID>)" --body-file /tmp/pr-$ARGUMENTS.md`
      (`<ID>` es `$ARGUMENTS`). El check "PR title" rechaza títulos que no tengan este formato.
      - `<tipo>` según el Tipo del issue: Feature → `feat`; Bug → `fix`; Seguridad → `fix`;
        Tech-debt → `refactor` (o `chore`/`ci`/`build`/`test` si el cambio es de herramientas,
        CI, build o solo tests); Spike → `docs`.
      - `<alcance>`: el componente principal tocado: `server`, `client`, `arch`, `infra`, `db`,
        `design` o `docs`. Uno solo y en minúsculas (el check rechaza `Server` o `server, client`).
      - Nota: el título del PR es el commit de `main` (squash) y sigue Conventional Commits.
   3. Usa project-explorer para seguir la CI (`gh pr checks`, `gh run watch`).
6. Usa code-reviewer sobre el PR (`gh pr diff`). Si pide cambios, vuelve a 3 solo con esos
   hallazgos (máx. 2 vueltas; si no se resuelve, detente y repórtame).
7. Dame el checklist de criterios de aceptación y el veredicto. NO hagas merge.
8. Si el issue no cumple la Definition of Ready de CLAUDE.md, DETENTE y dime qué falta.
