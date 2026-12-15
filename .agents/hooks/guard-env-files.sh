#!/usr/bin/env bash
# Antigravity PreToolUse (read_file) adapter.
# Mirrors .claude/settings.json deny rules: Read(./**/.env) and Read(./**/.env.*).
set -uo pipefail

input="$(cat)"

if command -v jq >/dev/null 2>&1; then
  path="$(printf '%s' "$input" | jq -r '.toolCall.args.Path // .toolCall.args.path // ""')"
else
  path="$(printf '%s' "$input" | python3 -c 'import sys,json; args=json.load(sys.stdin).get("toolCall",{}).get("args",{}); print(args.get("Path") or args.get("path") or "")')"
fi

base="$(basename -- "$path")"

case "$base" in
  .env.example|.env.model|.env.sample|.env.template)
    echo '{"decision":"allow"}'
    ;;
  .env|.env.*)
    echo '{"decision":"deny","reason":"BLOQUEADO por política del proyecto (.claude/settings.json): la lectura de archivos .env está prohibida."}'
    ;;
  *)
    echo '{"decision":"allow"}'
    ;;
esac

exit 0
