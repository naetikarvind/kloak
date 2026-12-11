#!/usr/bin/env bash
# Lightweight multi-agent claim board.
#
# State lives OUTSIDE the repo's working tree -- in the shared git common
# directory (git rev-parse --git-common-dir) -- so every worktree and every
# branch checkout of this repository, on this machine, sees the same board
# without needing a commit, a push, or a merge. It is never added to git
# history; see ../AGENTS.md for the rationale.
set -euo pipefail

GIT_COMMON_DIR="$(git rev-parse --git-common-dir 2>/dev/null || true)"
if [ -z "$GIT_COMMON_DIR" ]; then
  echo "error: not inside a git repository" >&2
  exit 1
fi
STATE_DIR="$(cd "$GIT_COMMON_DIR" && pwd)/agent-coordination"
mkdir -p "$STATE_DIR"
CLAIMS_FILE="$STATE_DIR/claims.json"
[ -f "$CLAIMS_FILE" ] || echo "[]" > "$CLAIMS_FILE"

PY="${PYTHON:-python3}"

cmd="${1:-}"
shift || true

case "$cmd" in
  claim)
    agent="${1:?Usage: claim.sh claim <agent-name> <scope description>}"
    scope="${2:?Usage: claim.sh claim <agent-name> <scope description>}"
    branch="$(git branch --show-current 2>/dev/null || echo unknown)"
    "$PY" - "$CLAIMS_FILE" "$agent" "$scope" "$branch" "$PWD" <<'PYEOF'
import json, sys, time, uuid
path, agent, scope, branch, cwd = sys.argv[1:6]
with open(path) as f:
    claims = json.load(f)
claims.append({
    "id": str(uuid.uuid4())[:8],
    "agent": agent,
    "scope": scope,
    "branch": branch,
    "path": cwd,
    "started_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
})
with open(path, "w") as f:
    json.dump(claims, f, indent=2)
print(f"Claimed '{scope}' for {agent} on branch {branch}.")
PYEOF
    ;;

  release)
    agent="${1:?Usage: claim.sh release <agent-name> [scope substring]}"
    needle="${2:-}"
    "$PY" - "$CLAIMS_FILE" "$agent" "$needle" <<'PYEOF'
import json, sys
path, agent, needle = sys.argv[1:4]
with open(path) as f:
    claims = json.load(f)
kept = [c for c in claims if not (c["agent"] == agent and (not needle or needle in c["scope"]))]
removed = len(claims) - len(kept)
with open(path, "w") as f:
    json.dump(kept, f, indent=2)
print(f"Released {removed} claim(s) for {agent}.")
PYEOF
    ;;

  list)
    "$PY" - "$CLAIMS_FILE" <<'PYEOF'
import json, sys, time
path = sys.argv[1]
with open(path) as f:
    claims = json.load(f)
if not claims:
    print("No active claims.")
    sys.exit(0)
now = time.time()
for c in claims:
    started = c.get("started_at", "?")
    stale = ""
    try:
        age_h = (now - time.mktime(time.strptime(started, "%Y-%m-%dT%H:%M:%SZ"))) / 3600
        if age_h > 12:
            stale = "  [STALE >12h, consider releasing]"
    except Exception:
        pass
    print(f"[{c.get('id', '?')}] {c['agent']}: {c['scope']}  (branch: {c.get('branch', '?')}, since {started}){stale}")
PYEOF
    ;;

  check)
    needle="${1:?Usage: claim.sh check <scope substring>}"
    "$PY" - "$CLAIMS_FILE" "$needle" <<'PYEOF'
import json, sys
path, needle = sys.argv[1:3]
with open(path) as f:
    claims = json.load(f)
hits = [c for c in claims if needle.lower() in c["scope"].lower()]
if hits:
    for c in hits:
        print(f"CONFLICT: {c['agent']} already claims '{c['scope']}' (branch {c.get('branch', '?')}, since {c.get('started_at', '?')})")
    sys.exit(1)
print("No conflicting claims.")
PYEOF
    ;;

  *)
    echo "Usage: claim.sh {claim|release|list|check} ..." >&2
    exit 1
    ;;
esac
