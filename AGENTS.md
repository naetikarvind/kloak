# Multi-Agent Coordination

This project may be worked on by more than one AI coding agent at the same
time, on the same machine (for example Claude Code and Antigravity/Gemini).
`AGENTS.md` is a convention several agentic coding tools read automatically;
if yours doesn't, it should be pointed here from its own instructions file
(`CLAUDE.md`, `GEMINI.md`, etc).

## Before starting substantial work

1. Run `.agents/claim.sh list` to see what's already claimed.
2. If your task overlaps an active claim from a different agent, stop and
   ask the human which one should proceed, rather than both editing the
   same area.
3. Claim your own scope:
   `.agents/claim.sh claim "<your agent name>" "<short scope, e.g. 'browser-extension XSS fix'>"`
4. When you're done (or stopping before finishing), release it:
   `.agents/claim.sh release "<your agent name>"`

Claims are local to this machine (stored outside the repo's working tree, in
the shared git directory) and are never committed. They exist only to stop
two agents clobbering each other's work in real time — they are not project
history, and they do not replace commit messages or PR descriptions.

## Division of labor

See [`.agents/ROLES.md`](.agents/ROLES.md) for this project's current split
of responsibility between agents. Work that doesn't clearly belong to
either should be flagged to the human rather than guessed at.

Prefer working on your own git branch (or git worktree) rather than directly
on the shared default branch — that way, even without an active claim,
simultaneous work rarely touches the same files, and changes land through
a deliberate merge/PR rather than silently overwriting each other.

## Before merging

Check `.agents/claim.sh list` for anything the other agent still has active
in the same area before merging into a shared branch.
