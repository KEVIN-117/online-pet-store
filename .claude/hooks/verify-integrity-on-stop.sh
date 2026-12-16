#!/usr/bin/env bash
# Stop: antes de que Claude dé el turno por terminado, busca tests debilitados en los cambios
# de la rama (scripts/verify/test-integrity.sh) para server/ y client/.
# Exit 2 = Claude no se detiene y recibe las alertas en stderr para corregirlas o justificarlas.
#
# No corre tests: solo lee el diff, tarda menos de un segundo.
# Bloquea una sola vez por conjunto de alertas: si Claude ya las vio y las justificó, el mismo
# conjunto no vuelve a bloquear (se guarda un hash en .git/, fuera del repo versionado).
set -uo pipefail

input="$(cat)"
if command -v jq >/dev/null 2>&1; then
  active="$(printf '%s' "$input" | jq -r '.stop_hook_active // false')"
else
  active="$(printf '%s' "$input" | python3 -c 'import sys,json; print(str(json.load(sys.stdin).get("stop_hook_active", False)).lower())')"
fi
# Ya se bloqueó en este turno: no entrar en un bucle.
[[ "$active" == "true" ]] && exit 0

root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null)}"
[[ -n "$root" && -f "$root/scripts/verify/test-integrity.sh" ]] || exit 0
cd "$root" || exit 0

alerts=""
for area in server client; do
  out="$(bash scripts/verify/test-integrity.sh "$area" 2>/dev/null)"
  code=$?
  # 0 sin alertas, 64 sin ref base u otro problema de uso: no bloquear.
  [[ $code -eq 1 ]] || continue
  lines="$(grep '^ALERTA' <<<"$out")"
  [[ -n "$lines" ]] && alerts+="[$area]"$'\n'"$lines"$'\n'
done
[[ -z "$alerts" ]] && exit 0

# Mismo conjunto de alertas que ya se reportó: no repetir.
git_dir="$(git rev-parse --git-dir 2>/dev/null)" || exit 0
stamp="$git_dir/verify-integrity-last"
if command -v sha256sum >/dev/null 2>&1; then
  hash="$(printf '%s' "$alerts" | sha256sum | cut -d' ' -f1)"
else
  hash="$(printf '%s' "$alerts" | shasum -a 256 | cut -d' ' -f1)"
fi
[[ -f "$stamp" && "$(cat "$stamp" 2>/dev/null)" == "$hash" ]] && exit 0
printf '%s' "$hash" >"$stamp" 2>/dev/null || true

{
  echo "Integridad de tests: el diff de la rama tiene alertas de tests o verificación debilitados."
  echo
  printf '%s' "$alerts"
  echo
  echo "Para cada alerta: corrígela, o explica en tu respuesta por qué es legítima (por ejemplo,"
  echo "se borró el test porque se borró la función que probaba). No silencies el chequeo."
  echo "Detalle: bash scripts/verify/test-integrity.sh <server|client>. Para verificar todo: /verify-server o /verify-client."
} >&2
exit 2
