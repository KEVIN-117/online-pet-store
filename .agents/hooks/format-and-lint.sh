#!/usr/bin/env bash
# Antigravity PostToolUse (edit_file|write_file) adapter.
# Delegates formatting and linting of the edited file to .claude/hooks/format-and-lint.sh.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
CLAUDE_HOOK="$REPO_ROOT/.claude/hooks/format-and-lint.sh"

input="$(cat)"

if command -v jq >/dev/null 2>&1; then
  tool_err="$(printf '%s' "$input" | jq -r '.error // ""')"
  file_path="$(printf '%s' "$input" | jq -r '.toolCall.args.Path // .toolCall.args.path // ""')"
else
  tool_err="$(printf '%s' "$input" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("error") or "")')"
  file_path="$(printf '%s' "$input" | python3 -c 'import sys,json; args=json.load(sys.stdin).get("toolCall",{}).get("args",{}); print(args.get("Path") or args.get("path") or "")')"
fi

if [[ -n "$tool_err" || -z "$file_path" || ! -f "$file_path" || ! -x "$CLAUDE_HOOK" ]]; then
  echo '{}'
  exit 0
fi

if command -v jq >/dev/null 2>&1; then
  claude_payload="$(jq -cn --arg fp "$file_path" '{"tool_input":{"file_path":$fp}}')"
else
  claude_payload="$(python3 -c 'import sys,json; print(json.dumps({"tool_input":{"file_path":sys.argv[1]}}))' "$file_path")"
fi

lint_out="$(printf '%s' "$claude_payload" | "$CLAUDE_HOOK" 2>&1)"
rc=$?

if [[ $rc -ne 0 && -n "$lint_out" ]]; then
  if command -v jq >/dev/null 2>&1; then
    jq -cn --arg msg "$lint_out" '{"overwriteResult":$msg}'
  else
    python3 -c 'import sys,json; print(json.dumps({"overwriteResult":sys.argv[1]}))' "$lint_out"
  fi
  exit 0
fi

echo '{}'
exit 0
