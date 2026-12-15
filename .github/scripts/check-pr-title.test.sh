#!/usr/bin/env bash
# Prueba check-pr-title.sh contra una tabla de títulos válidos e inválidos.
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
target="$script_dir/check-pr-title.sh"
failures=0

valid_titles=(
  "feat(server): algo (SRV-999)"
  "fix: algo"
  "ci(client): algo"
  "refactor(server)!: algo"
  "chore(main): release server 1.2.0"
  "revert: algo"
  "deps: algo"
)

invalid_titles=(
  "SRV-999: algo"
  "Feat: algo"
  "feat algo"
  "feat(): algo"
  "feat(x):"
  "feat(x): "
  ""
)

run_case() {
  local title="$1" output status
  set +e
  output="$(PR_TITLE="$title" bash "$target" 2>&1)"
  status=$?
  set -e
  printf '%s\n%s\n' "$status" "$output"
}

for title in "${valid_titles[@]}"; do
  result="$(run_case "$title")"
  status="${result%%$'\n'*}"
  if [[ "$status" == "0" ]]; then
    echo "ok   valido:   '$title'"
  else
    echo "FAIL valido:   '$title' (codigo $status)"
    failures=$((failures + 1))
  fi
done

for title in "${invalid_titles[@]}"; do
  result="$(run_case "$title")"
  status="${result%%$'\n'*}"
  output="${result#*$'\n'}"
  if [[ "$status" == "1" && "$output" == *"::error title=PR title::"* && "$output" == *"feat(server): carrito con cupones (SRV-012)"* ]]; then
    echo "ok   invalido: '$title'"
  else
    echo "FAIL invalido: '$title' (codigo $status)"
    failures=$((failures + 1))
  fi
done

# Variable ausente: debe ser inválido (código 1), no error de variable sin definir.
set +e
output="$(env -u PR_TITLE bash "$target" 2>&1)"
status=$?
set -e
if [[ "$status" == "1" && "$output" == *"::error title=PR title::"* ]]; then
  echo "ok   invalido: PR_TITLE ausente"
else
  echo "FAIL invalido: PR_TITLE ausente (codigo $status)"
  failures=$((failures + 1))
fi

if ((failures > 0)); then
  echo "$failures caso(s) fallaron"
  exit 1
fi
echo "Todos los casos pasaron"
