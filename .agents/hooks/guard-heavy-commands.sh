#!/usr/bin/env bash
# Antigravity PreToolUse (run_command) adapter.
# Reuses .claude/hooks/guard-heavy-commands.sh and enforces .claude/settings.json deny rules.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
CLAUDE_HOOK="$REPO_ROOT/.claude/hooks/guard-heavy-commands.sh"

input="$(cat)"

extract_cmd() {
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$input" | jq -r '.toolCall.args.CommandLine // .toolCall.args.commandLine // ""'
  else
    printf '%s' "$input" | python3 -c 'import sys,json; args=json.load(sys.stdin).get("toolCall",{}).get("args",{}); print(args.get("CommandLine") or args.get("commandLine") or "")'
  fi
}

json_deny() {
  local reason="$1"
  if command -v jq >/dev/null 2>&1; then
    jq -cn --arg reason "$reason" '{"decision":"deny","reason":$reason}'
  else
    python3 -c 'import sys,json; print(json.dumps({"decision":"deny","reason":sys.argv[1]}))' "$reason"
  fi
  exit 0
}

cmd="$(extract_cmd)"
if [[ -z "$cmd" ]]; then
  echo '{"decision":"allow"}'
  exit 0
fi

# Mirror .claude/settings.json deny rules for destructive commands
if [[ "$cmd" =~ rm[[:space:]]+-[a-zA-Z]*r[a-zA-Z]*f || "$cmd" =~ rm[[:space:]]+-[a-zA-Z]*f[a-zA-Z]*r ]]; then
  json_deny "BLOQUEADO por política del proyecto (.claude/settings.json): rm -rf está prohibido."
fi

if [[ "$cmd" =~ git[[:space:]]+push[[:space:]].*--force([[:space:]]|$) ]]; then
  json_deny "BLOQUEADO por política del proyecto (.claude/settings.json): git push --force está prohibido."
fi

# Delegate heavy-command checks to .claude/hooks/guard-heavy-commands.sh
if [[ -x "$CLAUDE_HOOK" ]]; then
  if command -v jq >/dev/null 2>&1; then
    claude_payload="$(jq -cn --arg cmd "$cmd" '{"tool_input":{"command":$cmd}}')"
  else
    claude_payload="$(python3 -c 'import sys,json; print(json.dumps({"tool_input":{"command":sys.argv[1]}}))' "$cmd")"
  fi

  err_out="$(printf '%s' "$claude_payload" | "$CLAUDE_HOOK" 2>&1 >/dev/null)"
  rc=$?
  if [[ $rc -ne 0 ]]; then
    json_deny "${err_out:-BLOQUEADO por .claude/hooks/guard-heavy-commands.sh}"
  fi
fi

echo '{"decision":"allow"}'
exit 0
