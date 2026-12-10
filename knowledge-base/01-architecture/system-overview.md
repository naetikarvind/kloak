# System Overview & Architecture

Kloak is designed around a **Single Local Source of Truth** (`~/.kloak/vault.kloak`) paired with an **Always-On Background Authority**. Rather than embedding separate vault copies inside browsers or launching heavy monolithic UI processes just to serve an autofill request, Kloak isolates vault ownership in a lightweight background host and serves thin, responsive clients over authenticated local transports.

---

## High-Level Topology

```mermaid
flowchart TD
    VaultFile["~/.kloak/vault.kloak<br/>(Encrypted Envelope + Payload)"]

    subgraph macOSAuthority["macOS Background Authority (com.kloak.helper)"]
        Helper["KloakHelper.app (LSUIElement)<br/>Single-Instance flock + IPCServer + LanSyncService"]
    end

    subgraph DesktopClients["Desktop UI & Shell Clients"]
        MacApp["Kloak.app (SwiftUI Liquid Glass)<br/>isClientMode -> HelperClient RPC"]
        QuickPanel["Global HotKey Overlay (⌘\)<br/>AccessibilityAutofillPanel"]
        Raycast["Raycast Extension (6 commands)"]
        CLI["Node CLI / @kloak/daemon"]
    end

    subgraph Browsers["Browsers (Chrome, Brave, Arc, Edge, Opera, Firefox)"]
        ExtBG["MV3 Background Service Worker"]
        ExtPopup["Popup & Side Panel"]
        ExtContent["Closed Shadow DOM Content Script"]
    end

    subgraph Peers["Peer & Cloud Sync"]
        iCloud["iCloud Drive<br/>(~/Library/Mobile Documents/.../Kloak/vault.kloak)"]
        Mobile["iOS & Android Apps<br/>(kloak-lan-v1 over _kloak-sync._tcp :53154)"]
    end

    VaultFile <-->|NSFileCoordinator / Atomic R-W| Helper
    Helper <-->|"UDS ~/.kloak/kloak.sock / HTTP 127.0.0.1:53152"| MacApp
    MacApp --- QuickPanel
    Helper <-->|"127.0.0.1:53152 (PNA CORS)"| ExtBG
    Helper <-->|"32-bit Native Messaging (app.kloak.native)"| ExtBG
    ExtBG --- ExtPopup
    ExtBG --- ExtContent
    Helper <-->|"UDS / HTTP JSON-RPC"| Raycast
    Helper <-->|"127.0.0.1:53152"| CLI
    Helper <-->|Encrypted Blob Sync| iCloud
    Helper <-->|"X25519 + AES-256-GCM LAN Merge"| Mobile
```

---

## Standalone `KloakHelper` Daemon Architecture

Originally, the macOS SwiftUI GUI (`Kloak.app`) ran the IPC server directly. Closing or quitting the main window immediately severed browser extension autofill, Raycast lookups, and background session expiry notifications.

Commit [`936253b`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakHelper/HelperMain.swift) resolved this structurally by splitting the monolithic app into two coordinated binaries bundled together inside `Kloak.app/Contents/Helpers/`:

1. **[`KloakHelper.app`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakHelper/HelperMain.swift)** (`com.kloak.helper`, headless `LSUIElement` via `NSApp.setActivationPolicy(.accessory)`):
   - Runs as a persistent macOS `LaunchAgent` (`com.kloak.helper.plist`) and owns disk persistence (`VaultStore`), `ICloudSyncService`, `LanSyncService` (`_kloak-sync._tcp` on port `53154`), `SessionMonitorService`, and `IPCServer` (`127.0.0.1:53152` + `~/.kloak/kloak.sock`).
   - Enforces single-instance exclusivity using POSIX `flock` (`c_flock`) in [`IPCServer.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/IPCServer.swift).
   - Auto-installs native messaging host manifests for Chromium-family browsers and Firefox at startup.
   - Emits `DistributedNotificationCenter` events (`com.kloak.helper.autofillRequested`) when global OS shortcuts or autofill triggers need the GUI panel.
2. **[`Kloak.app`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/VaultStore.swift)** (`com.kloak.app`, User-facing Liquid Glass UI):
   - Auto-installs and launches `KloakHelper` via [`HelperInstaller.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/HelperInstaller.swift).
   - Operates with `VaultStore.shared.isClientMode = true`, delegating reads, writes, locks, unlocks, merges, and settings updates over `HelperClient` (`VaultStore+HelperClient.swift`) so helper state and GUI state never drift out of sync.
   - Can be completely quit (`⌘Q`) without locking or interrupting browser autofill, LAN sync, or Session Watch background timers.

---

## Core Design Principles

1. **Zero Cloud Dependency by Default**: Kloak runs entirely on local loopback IPC, local Unix sockets, and local encrypted storage. Cloud sync (optional Apple iCloud Drive on macOS) strictly uploads the pre-encrypted `.kloak` envelope; no remote telemetry or vendor server exists.
2. **Envelope Encryption with Key Separation**: The master password derives a temporary wrapping key (`KWK`), never stored alongside plaintext secrets; actual item payloads are encrypted by an independent random 256-bit `VaultKey`.
3. **Bi-Directional Lock Consistency**: Locking or unlocking from any surface (macOS GUI, `KloakHelper`, browser popup, Side Panel, Raycast, or CLI) immediately propagates across all connected peers, clearing decrypted extension memory (`cachedItems`) and updating tab badges.
4. **Cross-Platform Wire Parity**: The `@kloak/core` TypeScript implementation, Swift macOS/iOS engines (`CryptoEngine.swift`), and Kotlin Android engine (`KloakCrypto.kt`) share exact byte-level cryptographic parameters, JSON schemas, and `kloak-lan-v1` merge semantics.
