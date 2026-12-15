#!/usr/bin/env bash
# PostToolUse (Edit|MultiEdit|Write): formatea y lintea SOLO el archivo editado.
# Exit 2 = le devuelve los errores al agente para que los corrija.
set -uo pipefail

input="$(cat)"
if command -v jq >/dev/null 2>&1; then
  file="$(printf '%s' "$input" | jq -r '.tool_input.file_path // ""')"
else
  file="$(printf '%s' "$input" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))')"
fi
[[ -z "$file" || ! -f "$file" ]] && exit 0

# Busca hacia arriba el directorio que contiene el archivo marcador ($2)
find_up() {
  local dir; dir="$(cd "$(dirname "$1")" && pwd)"
  while [[ "$dir" != "/" ]]; do
    [[ -e "$dir/$2" ]] && { echo "$dir"; return 0; }
    dir="$(dirname "$dir")"
  done
  return 1
}

fail() { echo "$1" >&2; exit 2; }

case "$file" in
  *.go)
    command -v gofmt >/dev/null 2>&1 || exit 0
    gofmt -w "$file" >/dev/null 2>&1 || true
    mod="$(find_up "$file" go.mod)" || exit 0
    pkg="$(cd "$(dirname "$file")" && pwd)"
    out="$(cd "$mod" && go vet "$pkg" 2>&1)" \
      || fail "go vet encontró problemas en $file:
$out"
    ;;

  *.ts|*.tsx|*.mts|*.js|*.jsx|*.mjs)
    root="$(find_up "$file" package.json)" || exit 0
    [[ -d "$root/node_modules" ]] || exit 0
    cd "$root"
    if ls .prettierrc* prettier.config.* >/dev/null 2>&1; then
      bunx --no-install prettier --write --log-level warn "$file" >/dev/null 2>&1 || true
    fi
    out="$(bunx --no-install eslint --fix --max-warnings=0 "$file" 2>&1)" \
      || fail "ESLint encontró problemas en $file:
$out"
    ;;
esac

exit 0
