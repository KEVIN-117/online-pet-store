#!/usr/bin/env bash
# PreToolUse (Bash): bloquea comandos demasiado pesados para el host.
# Exit 2 = bloquear; el mensaje en stderr le llega al agente para que corrija el comando.
set -uo pipefail

input="$(cat)"
if command -v jq >/dev/null 2>&1; then
  cmd="$(printf '%s' "$input" | jq -r '.tool_input.command // ""')"
else
  cmd="$(printf '%s' "$input" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))')"
fi

block() {
  echo "BLOQUEADO por recursos del host: $1" >&2
  echo "Ver 'Recursos del host' en CLAUDE.md." >&2
  exit 2
}

# Server (Jest): suite completa sin archivo .spec ni -t
if [[ "$cmd" =~ (bun[[:space:]]+run[[:space:]]+test(:e2e|:cov)?|jest)([[:space:]]|$) ]] && [[ ! "$cmd" =~ \.(spec|e2e-spec)\.ts ]] && [[ ! "$cmd" =~ (-t|--testNamePattern)[[:space:]=] ]]; then
  block "Jest sin archivo .spec ni -t corre la suite completa. Indica un archivo; la suite completa la corre la CI."
fi

# Client: vitest sin archivo concreto
if [[ "$cmd" =~ vitest([[:space:]]+run)?([[:space:]]|$) ]] && [[ ! "$cmd" =~ \.(test|spec)\.(ts|tsx|js|jsx) ]]; then
  block "vitest sin archivo .test/.spec. Corre un archivo por vez."
fi

# Playwright sin archivo concreto ni --grep
if [[ "$cmd" =~ playwright[[:space:]]+test ]] && [[ ! "$cmd" =~ \.spec\.(ts|mts|js) ]] && [[ ! "$cmd" =~ --grep[[:space:]=] ]]; then
  block "Playwright sin archivo .spec ni --grep. Corre un spec por vez."
fi

# Docker: nada de builds de todas las imágenes a la vez
if [[ "$cmd" =~ docker[[:space:]-]+compose[[:space:]].*build ]] && [[ ! "$cmd" =~ build[[:space:]]+[a-z] ]]; then
  block "docker compose build sin servicio. Indica uno: docker compose build server."
fi

exit 0
