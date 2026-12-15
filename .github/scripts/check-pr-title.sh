#!/usr/bin/env bash
# Valida que el título del PR siga Conventional Commits (lo que lee release-please).
# Entrada: variable de entorno PR_TITLE. Código 0 si es válido, 1 si no.
set -euo pipefail

title="${PR_TITLE:-}"
pattern='^(feat|fix|perf|revert|docs|style|chore|refactor|test|build|ci|deps)(\([a-z0-9][a-z0-9._/-]*\))?!?: [^[:space:]].*$'

if [[ "$title" =~ $pattern ]]; then
  echo "Título válido: $title"
  exit 0
fi

# GitHub interprets %, CR and LF inside workflow command messages: escape them so the title shows as written.
shown="${title//%/%25}"
shown="${shown//$''/%0D}"
shown="${shown//$'
'/%0A}"
echo "::error title=PR title::Título inválido: '${shown}'. Formato esperado: <tipo>(<alcance>)!: <descripción>, con tipo en feat|fix|perf|revert|docs|style|chore|refactor|test|build|ci|deps, alcance opcional y no vacío. Ejemplo: feat(server): carrito con cupones (SRV-012)"
exit 1
