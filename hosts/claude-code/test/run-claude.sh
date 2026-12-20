#!/usr/bin/env bash
# Runs one hosted scenario: Claude Code headless (`claude -p`) with the mod, against the scripted stub, in a scratch
# folder with its own config. Usage: run-claude.sh <scenario dir> <out dir> [prompt]
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
scenario=$(cd "$1" && pwd); out=$2; prompt=${3:-"Check this repository."}
mkdir -p "$out/work" "$out/config"; out=$(cd "$out" && pwd)
# the scenario's files (work/) and its script, with @WORK@ standing for the work folder
[ -d "$scenario/work" ] && cp -r "$scenario/work/." "$out/work/"
sed "s#@WORK@#$out/work#g" "$scenario/script.json" > "$out/script.json"
port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
python3 -I "$here/../../shared/stub.py" "$out/script.json" "$out/requests.jsonl" "$port" & stub=$!
trap 'kill $stub 2>/dev/null || true' EXIT
sleep 0.4
cd "$out/work"
env -i HOME="$HOME" PATH="$PATH" CLAUDE_CONFIG_DIR="$out/config" \
  ANTHROPIC_BASE_URL="http://127.0.0.1:$port" ANTHROPIC_AUTH_TOKEN=stub ANTHROPIC_MODEL=claude-sonnet-5-5 \
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
  FAUSTH_HARNESS="$scenario/harness.yaml" FAUSTH_DEPLOYMENT="$scenario/deployment.yaml" FAUSTH_LOG="$out/fausth.log.jsonl" FAUSTH_FIXTURE="$out/fixture" \
  claude -p "$prompt" --plugin-dir "$here/../plugin" --permission-mode bypassPermissions --output-format json \
    --debug-file "$out/debug.txt" < /dev/null > "$out/result.json" 2> "$out/stderr.txt" || echo "claude exited $?" >&2
