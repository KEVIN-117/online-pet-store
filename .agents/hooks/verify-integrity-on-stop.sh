#!/usr/bin/env bash
# Antigravity Stop adapter.
# Reutiliza .claude/hooks/verify-integrity-on-stop.sh: si el diff de la rama tiene alertas de
# tests debilitados, devuelve {"decision":"continue"} para que el agente las corrija o justifique.
# Antigravity ignora hooks que fallan (fail open), así que ante cualquier error se permite el stop.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
CLAUDE_HOOK="$REPO_ROOT/.claude/hooks/verify-integrity-on-stop.sh"

allow() {
  echo '{"decision":"stop"}'
  exit 0
}

input="$(cat)"
[[ -f "$CLAUDE_HOOK" ]] || allow

if command -v jq >/dev/null 2>&1; then
  active="$(printf '%s' "$input" | jq -r '.continuationActive // false')"
else
  active="$(printf '%s' "$input" | python3 -c 'import sys,json; print(str(json.load(sys.stdin).get("continuationActive", False)).lower())')"
fi
# Ya se pidió continuar en esta ejecución: no entrar en un bucle.
[[ "$active" == "true" ]] && allow

err_out="$(printf '{"stop_hook_active":false}' | CLAUDE_PROJECT_DIR="$REPO_ROOT" bash "$CLAUDE_HOOK" 2>&1 >/dev/null)"
rc=$?
[[ $rc -eq 2 && -n "$err_out" ]] || allow

if command -v jq >/dev/null 2>&1; then
  jq -cn --arg reason "$err_out" '{"decision":"continue","reason":$reason}'
else
  python3 -c 'import sys,json; print(json.dumps({"decision":"continue","reason":sys.argv[1]}))' "$err_out"
fi
exit 0
