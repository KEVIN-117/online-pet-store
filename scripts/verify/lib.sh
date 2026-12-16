#!/usr/bin/env bash
# Funciones comunes de los scripts de verificación. Se carga con `source`, no se ejecuta.
# Uso desde otro script:  source "$(dirname "$0")/lib.sh"; verify_init "$@"
#
# Variables que deja definidas verify_init:
#   AREA      server | client
#   AREA_DIR  carpeta del área (server/ o client/)
#   BASE      ref base contra la que se compara (por defecto origin/main)
#   MB        merge-base entre BASE y HEAD (el punto donde nació la rama)
#   ROOT      raíz del repo

set -uo pipefail

verify_usage() {
  echo "Uso: $(basename "$0") <server|client> [base-ref]" >&2
  echo "  base-ref por defecto: origin/main (o main si no hay remoto)" >&2
  exit 64
}

verify_init() {
  [[ $# -ge 1 ]] || verify_usage
  AREA="$1"
  case "$AREA" in
    server | client) ;;
    *) verify_usage ;;
  esac
  ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
    echo "No estás dentro del repo git." >&2
    exit 64
  }
  cd "$ROOT" || exit 64
  AREA_DIR="$AREA"

  if [[ $# -ge 2 && -n "$2" ]]; then
    BASE="$2"
  elif git rev-parse --verify --quiet origin/main >/dev/null; then
    BASE="origin/main"
  else
    BASE="main"
  fi
  git rev-parse --verify --quiet "$BASE" >/dev/null || {
    echo "No existe la ref base '$BASE'. Prueba: git fetch origin main" >&2
    exit 64
  }
  MB="$(git merge-base "$BASE" HEAD)"
}

# Archivos que cambian respecto del merge-base: commits de la rama + cambios sin commitear
# + archivos nuevos sin trackear. Formato: "<estado>\t<ruta>" (A, M, D, R…). Sin filtro de área.
verify_changed_all() {
  {
    git diff --name-status --no-renames "$MB" --
    git ls-files --others --exclude-standard | sed 's/^/A\t/'
  } | awk -F'\t' '!seen[$2]++'
}

# Igual que verify_changed_all pero solo dentro del área.
verify_changed_area() {
  verify_changed_all | awk -F'\t' -v dir="$AREA_DIR/" 'index($2, dir) == 1'
}

# ¿Es un archivo de test? (unit, e2e, vitest, playwright)
verify_is_test() {
  [[ "$1" =~ \.(spec|e2e-spec|test)\.(ts|tsx|mts|js|jsx)$ ]]
}

# Diff unificado (merge-base → árbol de trabajo) de un archivo, incluidos los no trackeados.
verify_file_diff() {
  local f="$1"
  if git ls-files --error-unmatch -- "$f" >/dev/null 2>&1 || git cat-file -e "$MB:$f" 2>/dev/null; then
    git diff --no-color --no-renames -U0 "$MB" -- "$f"
  else
    git diff --no-color --no-index -U0 /dev/null "$f" 2>/dev/null
  fi
  return 0
}
