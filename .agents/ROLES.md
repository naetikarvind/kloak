# Division of Labor — Kloak

This is a starting split based on how each agent has actually been used on
this project so far — edit it as that changes. It is not enforced
automatically; it's a shared reference, kept accurate by whoever edits it.

| Agent | Primary responsibility | Notes |
|---|---|---|
| Antigravity | Interactive/IDE work: building & running `Kloak.app`/`KloakHelper` locally, Xcode/Swift build debugging, live manual testing, day-to-day feature work across the platform packages | Has been running `xcodebuild`/`swift build`, launching the built app, and probing the live IPC socket during development. |
| Claude Code | CLI-driven work: security review and hardening (see `knowledge-base/05-code-quality-and-security/`), test coverage, documentation/`knowledge-base/`, release scripting, cross-package audits | Currently mid-way through fixing the unauthenticated-IPC-server finding across the TS daemon and the Swift Helper. |

## Handling overlap

- If a task clearly fits one agent's row, that agent takes it without
  asking.
- If a task could fit either, or fits neither, flag it to the human instead
  of guessing — see `.agents/claim.sh check "<keyword>"` to confirm no one's
  already on it, and the Division of Labor table above for who'd be the
  better fit to ask.
