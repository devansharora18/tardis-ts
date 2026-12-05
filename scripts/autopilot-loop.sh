#!/usr/bin/env bash
# Keep sending "continue @autopilot" to an OpenCode session.
#
# Run this OUTSIDE the active session (a second terminal or tmux), never from
# inside the session it is driving. Stop with Ctrl-C or:
#   touch .autopilot-stop
#
# Usage:
#   SESSION=ses_... ./scripts/autopilot-loop.sh
#   ./scripts/autopilot-loop.sh          # continues the most recent session
set -u

SESSION="${SESSION:-${OPENCODE_SESSION_ID:-}}"
PROMPT="${PROMPT:-continue @autopilot}"
MAX="${MAX:-100}"
SLEEP="${SLEEP:-2}"
STOP_FILE="${STOP_FILE:-.autopilot-stop}"

if [[ -n "$SESSION" ]]; then
  TARGET=(--session "$SESSION")
else
  TARGET=(--continue)
fi

trap 'echo "stopped"; exit 130' INT TERM

for ((i = 1; i <= MAX; i++)); do
  if [[ -f "$STOP_FILE" ]]; then
    echo "stop file present: $STOP_FILE"
    exit 0
  fi
  echo "=== autopilot $i/$MAX $(date -Is)"
  if ! opencode run "${TARGET[@]}" --auto "$PROMPT"; then
    echo "opencode run failed at iteration $i"
    exit 1
  fi
  sleep "$SLEEP"
done

echo "reached MAX=$MAX; set MAX higher or start again"
