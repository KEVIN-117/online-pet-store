#!/usr/bin/env bash
# Busca en el diff de la rama señales de que los tests se debilitaron para "pasar":
# tests borrados o saltados, menos aserciones, aserciones vacías, configuración de
# test/lint/CI relajada y supresiones (@ts-ignore, eslint-disable, any) en el código.
#
# Uso: scripts/verify/test-integrity.sh <server|client> [base-ref]
#
# Compara el merge-base con el árbol de trabajo, así que incluye cambios sin commitear.
# Cada hallazgo sale con archivo:línea y el texto, para citarlo como evidencia.
#   ALERTA  casi siempre debilita la verificación. Se corrige o se justifica por escrito.
#   AVISO   puede ser legítimo. Se revisa a mano y se dice por qué está bien.
# Exit 0 sin alertas, 1 con al menos una alerta, 64 por uso incorrecto.
source "$(dirname "$0")/lib.sh"
verify_init "$@"

alerts=0
warns=0
alert() {
  printf 'ALERTA  %s  %s\n' "$1" "$2"
  alerts=$((alerts + 1))
}
warn() {
  printf 'AVISO   %s  %s\n' "$1" "$2"
  warns=$((warns + 1))
}
trim() { sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//' <<<"$1" | cut -c1-140; }

# Imprime "+<línea nueva>\t<texto>" y "-<línea vieja>\t<texto>" del diff de un archivo.
diff_lines() {
  verify_file_diff "$1" | awk '
    /^@@/ {
      split($2, o, ","); split($3, n, ",");
      old = substr(o[1], 2) + 0; new = substr(n[1], 2) + 0; next
    }
    /^(\+\+\+|---) / { next }
    /^\+/ { printf "+%d\t%s\n", new, substr($0, 2); new++; next }
    /^-/  { printf "-%d\t%s\n", old, substr($0, 2); old++; next }
  '
}

count_matches() { grep -oE "$1" <<<"$2" | wc -l | tr -d ' '; }

TEST_CASE_RE='(^|[^.[:alnum:]_])(it|test)(\.each\([^)]*\)[^(]*)?[[:space:]]*\('
SKIP_RE='(^|[^[:alnum:]_])((it|test|describe|suite)\.(skip|only|todo|fixme)|x(it|test|describe)|f(it|describe))[[:space:]]*\('
TAUTOLOGY_RE='expect\([[:space:]]*(true|false|1|0|null|undefined|"[^"]*"|'"'"'[^'"'"']*'"'"')[[:space:]]*\)\.(toBe|toEqual|toStrictEqual|toBeTruthy|toBeFalsy|toBeDefined)'
WEAK_RE='\.(toBeTruthy|toBeFalsy|toBeDefined|toBeUndefined)\(\)|expect\.anything\(\)|\.not\.toThrow\(\)|\.toHaveBeenCalled\(\)|\.toMatchSnapshot\(|\.toMatchInlineSnapshot\('
EMPTY_CATCH_RE='catch[[:space:]]*(\([^)]*\))?[[:space:]]*\{[[:space:]]*\}'
SUPPRESS_RE='@ts-(ignore|nocheck|expect-error)|eslint-disable|istanbul ignore|c8 ignore|v8 ignore'
ANY_RE='(:[[:space:]]*any([^[:alnum:]_]|$)|as[[:space:]]+any([^[:alnum:]_]|$)|<any>|as[[:space:]]+unknown[[:space:]]+as)'
DEBUG_RE='console\.(log|debug)\(|debugger;|(^|[^[:alnum:]_])(TODO|FIXME|XXX)([^[:alnum:]_]|$)'

echo "== Integridad de tests: $AREA (base $BASE @ $(git rev-parse --short "$MB"), HEAD $(git rev-parse --short HEAD)) =="

mapfile -t changed < <(verify_changed_area)
# Archivos fuera del área que controlan si la verificación es confiable.
mapfile -t guard_files < <(verify_changed_all | awk -F'\t' '
  $2 ~ /^\.github\/workflows\// || $2 ~ /^\.claude\/hooks\// || $2 == ".claude/settings.json" \
    || $2 ~ /^scripts\/verify\// || $2 ~ /^\.claude\/skills\/verify-/ || $2 == "docker-compose.yml"')

if [[ ${#changed[@]} -eq 0 && ${#guard_files[@]} -eq 0 ]]; then
  echo "Sin cambios en $AREA_DIR/ ni en archivos de CI/verificación."
  echo "RESULTADO: 0 alertas, 0 avisos"
  exit 0
fi

test_changed=0
code_changed=0
summary=()

for entry in "${changed[@]}"; do
  status="${entry%%$'\t'*}"
  file="${entry#*$'\t'}"

  # ---------- Archivos de test ----------
  if verify_is_test "$file"; then
    test_changed=1
    if [[ "$status" == D* ]]; then
      n_tests=$(git show "$MB:$file" 2>/dev/null | grep -cE "$TEST_CASE_RE")
      alert "$file" "archivo de test BORRADO ($n_tests casos en la base). ¿Se borró el código que probaba?"
      continue
    fi
    lines="$(diff_lines "$file")"
    weak_new=0
    added="$(grep -E '^\+' <<<"$lines" | cut -f2-)"
    removed="$(grep -E '^-' <<<"$lines" | cut -f2-)"
    t_add=$(count_matches "$TEST_CASE_RE" "$added")
    t_del=$(count_matches "$TEST_CASE_RE" "$removed")
    e_add=$(count_matches 'expect(\.[a-zA-Z]+)?\(' "$added")
    e_del=$(count_matches 'expect(\.[a-zA-Z]+)?\(' "$removed")
    summary+=("$(printf '%-60s casos +%s/-%s   expect +%s/-%s' "$file" "$t_add" "$t_del" "$e_add" "$e_del")")
    ((t_del > t_add)) && alert "$file" "quedan menos casos de test que en la base (+$t_add/-$t_del)"
    ((e_del > e_add)) && alert "$file" "quedan menos aserciones expect() que en la base (+$e_add/-$e_del)"

    while IFS=$'\t' read -r pos text; do
      [[ -z "$pos" ]] && continue
      ln="${pos:1}"
      if [[ "$pos" == +* ]]; then
        grep -qE "$SKIP_RE" <<<"$text" && alert "$file:$ln" "test saltado o aislado: $(trim "$text")"
        grep -qE "$TAUTOLOGY_RE" <<<"$text" && alert "$file:$ln" "aserción que siempre pasa: $(trim "$text")"
        grep -qE "$EMPTY_CATCH_RE" <<<"$text" && alert "$file:$ln" "catch vacío en un test (traga el fallo): $(trim "$text")"
        grep -qE "$SUPPRESS_RE" <<<"$text" && warn "$file:$ln" "supresión en test: $(trim "$text")"
        if grep -qE "$WEAK_RE" <<<"$text"; then
          if [[ "$status" == A* ]]; then
            weak_new=$((weak_new + 1))
          else
            warn "$file:$ln" "aserción débil, ¿prueba el valor real?: $(trim "$text")"
          fi
        fi
        grep -qE 'jest\.setTimeout|retryTimes|vi\.setConfig|test\.setTimeout|\.retries\(' <<<"$text" \
          && warn "$file:$ln" "timeout o reintentos en test: $(trim "$text")"
      else
        grep -qE 'expect(\.[a-zA-Z]+)?\(' <<<"$text" \
          && warn "$file:-$ln" "aserción quitada o cambiada (compárala con la nueva): $(trim "$text")"
      fi
    done <<<"$lines"
    ((weak_new > 0)) && warn "$file" "test nuevo con $weak_new aserciones débiles (toBeDefined, toBeTruthy, toHaveBeenCalled…): revisa que también afirme valores"
    continue
  fi

  # ---------- Snapshots ----------
  if [[ "$file" == *__snapshots__/* || "$file" == *.snap ]]; then
    warn "$file" "snapshot modificado: confirma que el cambio de salida es intencional"
    continue
  fi

  # ---------- Configuración de test, lint y tipos ----------
  base_name="$(basename "$file")"
  case "$base_name" in
    jest*.json | jest.config.* | vitest.config.* | vitest.setup.* | playwright.config.* | setup-tests.* | setupTests.*)
      warn "$file" "configuración de tests cambiada ($status): revisa qué tests dejan de correr"
      verify_file_diff "$file" | grep -E '^\+' | grep -vE '^\+\+\+' \
        | grep -E 'testPathIgnorePatterns|testRegex|testMatch|exclude|include|passWithNoTests|coverageThreshold|bail|testTimeout|retry' \
        | while IFS= read -r l; do echo "        ↳ $(trim "${l:1}")"; done
      continue
      ;;
    package.json)
      pj="$(verify_file_diff "$file" | grep -E '^[+-]' | grep -vE '^(\+\+\+|---)')"
      jest_re='"jest"[[:space:]]*:[[:space:]]*\{|"(testRegex|testMatch|testPathIgnorePatterns|coverageThreshold|collectCoverageFrom|rootDir|passWithNoTests)"'
      if grep -qE "$jest_re" <<<"$pj"; then
        alert "$file" "cambió la configuración de Jest en package.json: $(grep -E "$jest_re" <<<"$pj" | head -4 | tr -s ' ' | tr '\n' ' ')"
      fi
      if grep -E '^\+' <<<"$pj" | grep -qE '"(test|test:e2e|test:cov|lint)"[[:space:]]*:'; then
        alert "$file" "cambió un script de test o lint: $(grep -E '^[+-].*"(test|test:e2e|test:cov|lint)"' <<<"$pj" | tr '\n' ' ' | cut -c1-200)"
      fi
      grep -E '^\+' <<<"$pj" | grep -qE 'passWithNoTests|--silent|\|\| true' \
        && alert "$file" "se agregó --passWithNoTests, --silent o '|| true' a un script"
      continue
      ;;
    tsconfig*.json)
      ts="$(verify_file_diff "$file" | grep -E '^\+' | grep -vE '^\+\+\+')"
      if [[ "$status" == M* ]] && grep -qE '"(strict|strictNullChecks|noImplicitAny|noUnusedLocals|noUncheckedIndexedAccess)"[[:space:]]*:[[:space:]]*false|"skipLibCheck"[[:space:]]*:[[:space:]]*true' <<<"$ts"; then
        alert "$file" "tsconfig más permisivo: $(grep -E '"(strict|strictNullChecks|noImplicitAny|noUnusedLocals|noUncheckedIndexedAccess|skipLibCheck)"' <<<"$ts" | sed 's/^+//' | tr -s ' ' | tr '\n' ' ' | cut -c1-160)"
      else
        warn "$file" "tsconfig cambiado ($status)$(grep -q '"exclude"' <<<"$ts" && echo ': cambió exclude, revisa qué deja de chequearse')"
      fi
      continue
      ;;
    .eslintrc* | eslint.config.* | .prettierrc* | .eslintignore | .prettierignore)
      es="$(verify_file_diff "$file" | grep -E '^\+' | grep -vE '^\+\+\+')"
      if [[ "$status" == M* ]] && grep -qE "'off'|\"off\"|: *0[,}]|ignorePatterns|ignores" <<<"$es"; then
        alert "$file" "regla de lint apagada o archivos ignorados: $(grep -E "'off'|\"off\"|: *0[,}]|ignorePatterns|ignores" <<<"$es" | sed 's/^+//' | tr -s ' ' | tr '\n' ' ' | cut -c1-160)"
      else
        warn "$file" "configuración de lint/formato cambiada ($status)"
      fi
      continue
      ;;
  esac

  # ---------- Código de producción ----------
  case "$file" in
    *.ts | *.tsx | *.mts | *.js | *.jsx | *.mjs) ;;
    *) continue ;;
  esac
  [[ "$status" == D* ]] && continue
  code_changed=1
  while IFS=$'\t' read -r pos text; do
    [[ "$pos" == +* ]] || continue
    ln="${pos:1}"
    grep -qE "$SUPPRESS_RE" <<<"$text" && alert "$file:$ln" "supresión de tipos/lint/cobertura: $(trim "$text")"
    grep -qE "$ANY_RE" <<<"$text" && alert "$file:$ln" "any o cast forzado (prohibido en CLAUDE.md): $(trim "$text")"
    grep -qE "$DEBUG_RE" <<<"$text" && alert "$file:$ln" "console.log, debugger o TODO (Definition of Done 3): $(trim "$text")"
    grep -qE "$EMPTY_CATCH_RE" <<<"$text" && warn "$file:$ln" "catch vacío: $(trim "$text")"
    grep -qE 'process\.env\.NODE_ENV[[:space:]]*[!=]==?[[:space:]]*.test.|process\.env\.JEST_WORKER_ID|import\.meta\.env\.VITEST|process\.env\.VITEST' <<<"$text" \
      && alert "$file:$ln" "el código se comporta distinto bajo test: $(trim "$text")"
  done < <(diff_lines "$file")
done

if ((code_changed == 1 && test_changed == 0)); then
  warn "$AREA_DIR/" "cambió código pero ningún archivo de test (Definition of Done 1 pide tests nuevos)"
fi

# ---------- CI, hooks y la propia verificación ----------
for entry in "${guard_files[@]}"; do
  status="${entry%%$'\t'*}"
  file="${entry#*$'\t'}"
  if [[ "$status" == D* ]]; then
    alert "$file" "archivo de CI/hooks/verificación BORRADO"
    continue
  fi
  g="$(verify_file_diff "$file" | grep -E '^\+' | grep -vE '^\+\+\+' | sed 's/^+//')"
  tolerant_re='continue-on-error:[[:space:]]*true|\|\|[[:space:]]*true|passWithNoTests|--no-verify|if:[[:space:]]*false'
  if [[ "$file" == .github/workflows/* && "$status" == M* ]] && grep -qE "$tolerant_re" <<<"$g"; then
    alert "$file" "la CI ahora tolera fallos: $(grep -E "$tolerant_re" <<<"$g" | head -2 | tr -s ' ' | tr '\n' ' ' | cut -c1-160)"
  else
    warn "$file" "CI, hooks o verificación cambiados ($status): revisa que siga fallando cuando debe"
  fi
done

if ((${#summary[@]} > 0)); then
  echo "-- Balance por archivo de test (líneas agregadas/quitadas) --"
  printf '%s\n' "${summary[@]}"
fi
echo "RESULTADO: $alerts alertas, $warns avisos"
((alerts == 0))
