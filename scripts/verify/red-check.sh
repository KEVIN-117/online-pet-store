#!/usr/bin/env bash
# Prueba en rojo: corre UN archivo de test de la rama contra el código de la base.
# Si el test también pasa sin el cambio, no está probando el cambio (Definition of Done 1).
#
# Uso: scripts/verify/red-check.sh <server|client> <archivo-de-test> [base-ref]
#   <archivo-de-test> relativo a la raíz del repo, p. ej. server/src/modules/auth/auth.service.spec.ts
#
# Cómo funciona: crea un worktree temporal en el merge-base, enlaza node_modules del área,
# copia solo ese archivo de test desde tu árbol de trabajo y lo corre. Luego borra el worktree.
# No toca tu árbol de trabajo. Es un comando pesado: no lo corras en paralelo con otro.
#
# Exit 0  ROJO confirmado (el test falla en la base)
# Exit 1  el test PASA en la base: no prueba el cambio
# Exit 3  no se pudo correr (sin runner, sin node_modules, e2e sin base de datos…)
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
[[ $# -ge 2 ]] || {
  echo "Uso: $(basename "$0") <server|client> <archivo-de-test> [base-ref]" >&2
  exit 64
}
test_file="$2"
source "$here/lib.sh"
verify_init "$1" "${3:-}"

[[ -f "$test_file" ]] || {
  echo "No existe $test_file (ruta relativa a la raíz del repo)." >&2
  exit 64
}
verify_is_test "$test_file" || {
  echo "$test_file no parece un archivo de test (*.spec.ts, *.e2e-spec.ts, *.test.tsx…)." >&2
  exit 64
}
[[ "$test_file" == "$AREA_DIR/"* ]] || {
  echo "$test_file no está dentro de $AREA_DIR/." >&2
  exit 64
}
[[ -d "$AREA_DIR/node_modules" ]] || {
  echo "NO-EJECUTADO: falta $AREA_DIR/node_modules. Corre 'bun install' en $AREA_DIR/ primero."
  exit 3
}

rel="${test_file#"$AREA_DIR"/}"
if [[ "$AREA" == server ]]; then
  if [[ "$test_file" == *.e2e-spec.ts ]]; then
    runner=(bun run test:e2e -- "$rel")
  else
    runner=(bun run test -- "$rel")
  fi
else
  if [[ "$test_file" == */e2e/* ]] || grep -q '@playwright/test' "$test_file"; then
    runner=(bunx playwright test "$rel")
  elif grep -q '"vitest"' "$AREA_DIR/package.json"; then
    runner=(bunx vitest run "$rel")
  else
    echo "NO-EJECUTADO: client/ no tiene vitest en package.json, no hay runner para $rel."
    exit 3
  fi
fi

wt="$(mktemp -d "${TMPDIR:-/tmp}/verify-red-XXXXXX")"
cleanup() {
  git -C "$ROOT" worktree remove --force "$wt" >/dev/null 2>&1 || true
  git -C "$ROOT" worktree prune >/dev/null 2>&1 || true
}
trap cleanup EXIT
git worktree add --detach --quiet "$wt" "$MB" || {
  echo "NO-EJECUTADO: no se pudo crear el worktree en $MB." >&2
  exit 3
}
ln -s "$ROOT/$AREA_DIR/node_modules" "$wt/$AREA_DIR/node_modules"
# Variables de entorno locales (no se leen, solo se enlazan para que el runner las cargue).
for envf in "$ROOT/$AREA_DIR"/.env "$ROOT/$AREA_DIR"/.env.test "$ROOT/$AREA_DIR"/.env.local; do
  [[ -f "$envf" ]] && ln -s "$envf" "$wt/$AREA_DIR/$(basename "$envf")"
done
mkdir -p "$(dirname "$wt/$test_file")"
cp "$test_file" "$wt/$test_file"
if git cat-file -e "$MB:$test_file" 2>/dev/null; then
  origin="test modificado en la rama"
else
  origin="test nuevo en la rama"
fi

echo "== Prueba en rojo: $test_file ($origin) contra $BASE @ $(git rev-parse --short "$MB") =="
echo "\$ (cd $AREA_DIR && ${runner[*]})"
log="$(cd "$wt/$AREA_DIR" && NO_COLOR=1 FORCE_COLOR=0 "${runner[@]}" 2>&1 | sed -E 's/\x1b\[[0-9;]*m//g'; exit "${PIPESTATUS[0]}")"
code=$?
tail -n 40 <<<"$log"
echo "--"
if ((code == 0)); then
  echo "RESULTADO: PASA EN LA BASE (exit 0). El test no detecta la ausencia del cambio: no cuenta como test que 'fallaba antes'."
  exit 1
fi
if grep -qE "Cannot find module|Module not found|Failed to resolve import|Cannot find name|TS2307" <<<"$log"; then
  echo "RESULTADO: ROJO por import inexistente (exit $code). Válido para código nuevo, pero confirma que el test también afirma comportamiento."
elif grep -qiE "ECONNREFUSED|Can't reach database|P1001|connect ECONN" <<<"$log"; then
  echo "RESULTADO: NO-EJECUTADO, falló por infraestructura (base de datos), no por el código (exit $code)."
  exit 3
else
  echo "RESULTADO: ROJO confirmado (exit $code). El test falla sin el cambio."
fi
exit 0
