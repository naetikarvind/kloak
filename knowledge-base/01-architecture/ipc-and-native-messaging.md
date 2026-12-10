# IPC Channels, Native Messaging & Single-Instance Coordination

Kloak connects local desktop interfaces, CLI tools, Raycast commands, and browser extensions to the active vault authority (`KloakHelper` or `@kloak/daemon`) over three coordinated loopback transports, protected by OS permissions and POSIX file locks.

---

## 1. Transport Architecture

| Channel | Endpoint / Format | Consumers | Security / Constraints |
| :--- | :--- | :--- | :--- |
| **Unix Domain Socket / Named Pipe** | macOS/Linux: `~/.kloak/kloak.sock` (`chmod 0o600`)<br/>Windows: `\\.\pipe\kloak` | `Kloak.app` (`HelperClient`), Raycast extension, local CLI (`daemon/src/ipc/socket-server.ts`) | Strictly scoped to current OS user UID via `0o600` POSIX permissions |
| **Loopback HTTP JSON-RPC** | `http://127.0.0.1:53152` | MV3 Browser Extension (`background.ts`), Raycast fallback, `kloak-cli` | Bound strictly to loopback `127.0.0.1`; emits `Access-Control-Allow-Private-Network: true` (`PNA` CORS) for Chrome/Brave/Opera preflights |
| **WebExtensions Native Messaging** | Stdin/Stdout 32-bit Little-Endian length-prefixed JSON (`app.kloak.native`) | Chrome, Brave, Edge, Arc, Opera, Firefox | Auto-spawns background daemon via Python bridge (`KloakHelper`) or Node (`host.ts`) if port `53152` is unreachable |

```mermaid
sequenceDiagram
    participant Ext as Browser Extension (MV3)
    participant NM as Native Host (app.kloak.native)
    participant Helper as KloakHelper (127.0.0.1:53152 / kloak.sock)
    participant App as Kloak.app (SwiftUI Client)

    Ext->>Helper: HTTP POST JSON-RPC (with PNA CORS headers)
    alt Helper reachable
        Helper-->>Ext: Encrypted-memory query result (items / TOTP / session state)
    else Helper offline
        Ext->>NM: 4-byte LE len + JSON request
        NM->>Helper: Launches KloakHelper / Node daemon & forwards RPC
        NM-->>Ext: Response + vault state
    end

    App->>Helper: HelperClient UDS/NWConnection RPC
    Note over App,Helper: Both observe identical VaultStore snapshot
    App->>Helper: lock() RPC
    Helper-->>Ext: active poll / VAULT_STATE_CHANGED -> purge cachedItems & reset badges
```

---

## 2. Single-Instance Guarantee & Orphan Cleanup

To avoid split-brain vault writes or `EADDRINUSE` collisions on port `53152` between Node daemons and `KloakHelper`:

1. **POSIX `flock` Lock ([`IPCServer.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/IPCServer.swift))**:
   - `KloakHelper` acquires an exclusive non-blocking `flock()` (`c_flock`) on its lockfile before binding `~/.kloak/kloak.sock` and `127.0.0.1:53152`.
2. **Orphan Node Daemon Eviction (`64cbfae`)**:
   - On startup, macOS `IPCServer` cleans up stale Unix socket files and orphaned background Node daemon processes occupying port `53152` so the native LaunchAgent cleanly holds authority.
3. **Auto-Installed Browser Native Messaging Manifests (`installNativeMessagingManifests`)**:
   - Both `KloakHelper` (`HelperMain.swift`) and `@kloak/daemon` write `app.kloak.native.json` across macOS `Application Support` paths for **Chrome, Brave, Edge, Arc, Opera, and Mozilla Firefox**, whitelisting both local development extension IDs and the signed Chrome Web Store extension ID.
   - Because macOS GUI apps run outside shell `PATH`, `KloakHelper` deploys a lightweight self-contained Python 3 length-prefixed JSON bridge script that checks port `53152` and launches `KloakHelper` on demand without requiring Node.js to be on Chrome's `PATH`.

---

## 3. Bi-Directional Lock & Snapshot Sync

Because MV3 service workers suspend intermittently and users lock vaults from either macOS (`⌘L` / menu / sleep) or the browser popup (`Lock`):

- **`VAULT_STATE_CHANGED` Broadcasting (`64cbfae`)**:
  - The extension background worker polls lightweight daemon status alongside active RPC calls.
  - Whenever `isUnlocked` transitions to `false`, `background.ts` immediately zeroes its in-memory `cachedItems`, clears cached session alerts where required, resets tab security badges, and broadcasts `VAULT_STATE_CHANGED` to open Popup and Side Panel views so they switch to the Lock screen in real time.
- **Distributed macOS Notifications**:
  - `KloakHelper` communicates UI triggers (such as spawning the Global HotKey autofill window) to `Kloak.app` via `DistributedNotificationCenter` (`com.kloak.helper.autofillRequested`).
- **Activity Reset**:
  - Every interactive read, copy, autofill, or generator RPC resets the active `autoLockMinutes` inactivity timer on the daemon (`3a1fd2f`), keeping long user workflows uninterrupted while still locking idle sessions.
