# .agents/

Supports running more than one AI coding agent on this project, on this
machine, without them clobbering each other. See the project root's
[`AGENTS.md`](../AGENTS.md) for the protocol itself; this file is a short
map for a human looking at this directory for the first time.

- **`claim.sh`** — the CLI an agent (or you) uses to claim a scope of work,
  check for conflicts, list active claims, and release a claim when done.
  Its live state is **not** stored in this repo — see `AGENTS.md` for why.
- **`ROLES.md`** — who owns what on *this* project. Edit it directly; it's
  just documentation, not read by any script.

## Quick commands

```bash
.agents/claim.sh list
.agents/claim.sh claim "<agent name>" "<what you're about to do>"
.agents/claim.sh check "<keyword>"
.agents/claim.sh release "<agent name>"
```
