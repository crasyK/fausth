#!/usr/bin/env bash
# Runs one hosted scenario: pi headless (`pi -p`) with the extension, against the scripted stub, in a scratch folder
# with its own agent folder. Usage: run-pi.sh <scenario dir> <out dir> [prompt]
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
scenario=$(cd "$1" && pwd); out=$2; prompt=${3:-"Check this repository."}
mkdir -p "$out/work" "$out/agent"; out=$(cd "$out" && pwd)
# the scenario's files (work/) and its script, with @WORK@ standing for the work folder
[ -d "$scenario/work" ] && cp -r "$scenario/work/." "$out/work/"
sed "s#@WORK@#$out/work#g" "$scenario/script.json" > "$out/script.json"
# a script with thinking turns runs on a reasoning model, so pi sends the thinking (and its signature) back
reasoning=false; grep -q '"thinking"' "$scenario/script.json" && reasoning=true
port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
cat > "$out/agent/models.json" <<JSON
{"providers": {"stub": {"baseUrl": "http://127.0.0.1:$port", "api": "anthropic-messages", "apiKey": "stub",
  "models": [{"id": "stub-model", "name": "Stub", "reasoning": $reasoning, "input": ["text"],
    "cost": {"input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0}, "contextWindow": 200000, "maxTokens": 8192}]}}}
JSON
# the scenario's pi settings (its retry settings, for one)
[ -f "$scenario/settings.json" ] && cp "$scenario/settings.json" "$out/agent/settings.json"
python3 -I "$here/../../shared/stub.py" "$out/script.json" "$out/requests.jsonl" "$port" & stub=$!
trap 'kill $stub 2>/dev/null || true' EXIT
sleep 0.4
cd "$out/work"
env -i HOME="$HOME" PATH="$PATH" \
  FAUSTH_HARNESS="$scenario/harness.yaml" FAUSTH_DEPLOYMENT="$scenario/deployment.yaml" \
  FAUSTH_LOG="$out/fausth.log.jsonl" FAUSTH_FIXTURE="$out/fixture" \
  "$here/../node_modules/.bin/pi" --agent-dir "$out/agent" --model stub/stub-model --no-session --offline \
    -e "$here/../extension/fausth.js" -p "$prompt" < /dev/null > "$out/result.txt" 2> "$out/stderr.txt" || echo "pi exited $?" >> "$out/stderr.txt"
