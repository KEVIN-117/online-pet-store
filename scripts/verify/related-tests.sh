#!/usr/bin/env bash
# Lista los tests que hay que correr para los cambios de la rama, uno por línea, y los
# archivos de código que cambiaron sin un test al lado. No corre nada.
#
# Uso: scripts/verify/related-tests.sh <server|client> [base-ref]
#
# Salida (una línea por archivo, sin duplicados):
#   UNIT     <ruta>   test unitario (Jest en server, Vitest en client)
#   E2E      <ruta>   test e2e (server/test/*.e2e-spec.ts o Playwright)
#   SIN-TEST <ruta>   código cambiado sin test hermano: revisar si necesita uno
source "$(dirname "$0")/lib.sh"
verify_init "$@"

out=()
add() { out+=("$1"$'\t'"$2"); }

while IFS=$'\t' read -r status file; do
  [[ "$status" == D* ]] && continue
  [[ -f "$file" ]] || continue
  case "$file" in
    *.ts | *.tsx | *.mts | *.js | *.jsx) ;;
    *) continue ;;
  esac

  if verify_is_test "$file"; then
    if [[ "$file" =~ \.e2e-spec\. || "$file" == */e2e/* || "$file" == */tests/e2e/* ]]; then
      add E2E "$file"
    else
      add UNIT "$file"
    fi
    continue
  fi

  # Archivos que no se testean por sí mismos
  case "$file" in
    */.* | *.d.ts | *.interface.ts | *.types.ts | */interfaces/* | */main.ts | *.module.ts | *.config.* | */migrations/* | */prisma/contract* \
      | */next-env.d.ts | */layout.tsx | */not-found.tsx | */index.ts) continue ;;
  esac

  dir="$(dirname "$file")"
  name="$(basename "$file")"
  stem="${name%.*}"
  ext="${name##*.}"
  found=""
  for cand in \
    "$dir/$stem.spec.$ext" "$dir/$stem.test.$ext" \
    "$dir/$stem.spec.ts" "$dir/$stem.test.ts" "$dir/$stem.test.tsx" \
    "$dir/__tests__/$stem.test.$ext" "$dir/__tests__/$stem.spec.$ext"; do
    if [[ -f "$cand" ]]; then
      add UNIT "$cand"
      found=1
      break
    fi
  done

  # Server: un cambio en server/src/modules/<modulo>/ también se cubre con su e2e.
  if [[ "$AREA" == server && "$file" =~ ^server/src/modules/([^/]+)/ ]]; then
    mod="${BASH_REMATCH[1]}"
    for e2e in server/test/"$mod".e2e-spec.ts server/test/"$mod"-*.e2e-spec.ts; do
      [[ -f "$e2e" ]] && add E2E "$e2e" && found=1
    done
  fi

  [[ -z "$found" ]] && add SIN-TEST "$file"
done < <(verify_changed_area)

if [[ ${#out[@]} -eq 0 ]]; then
  echo "Sin cambios de código en $AREA_DIR/ respecto de $BASE ($(git rev-parse --short "$MB"))."
  exit 0
fi
printf '%s\n' "${out[@]}" | awk -F'\t' '!seen[$0]++ { printf "%-9s %s\n", $1, $2 }' | sort -s -k1,1
