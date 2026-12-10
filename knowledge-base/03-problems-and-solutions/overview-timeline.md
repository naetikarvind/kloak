# Chronological Timeline: Development & Major Milestones (`Aug – Dec 2026`)

Across **413 development iterations** and **267+ git commits**, Kloak evolved from an initial TypeScript + SwiftUI prototype into a multi-platform password ecosystem spanning macOS, browsers, Raycast, Windows, iOS, Android, F-Droid, and GitHub Pages.

```mermaid
flowchart LR
    P1["Sep 1–7<br/>Foundation, IPC, Icons & Raycast"] --> P2["Sep 8–22<br/>Keychain Filtering, Onboarding & Privacy Portal"]
    P2 --> P3["Sep 30–Oct 22<br/>Windows Port, HotKey Overlay, JEV AI & iCloud"]
    P3 --> P4["Nov 2–29<br/>Hardware Keys, Bento UI, Sessions & KloakHelper Split"]
    P4 --> P5["Nov 30–Dec 10<br/>Quick Autofill Polish, Mobile LAN Sync, Droppy Web & CWS v1.3"]
```

---

## Phase 1: Foundation, IPC, Icons & Raycast (`Sep 1 – Sep 7, 2026`)
- **`c356b80` / `9d991dd` (Sep 1)**: Initial monorepo check-in containing `@kloak/core`, `@kloak/daemon`, macOS SwiftUI app, Chrome extension, Raycast extension, and docs.
- **`ddc5a2f` / `0ce080d` (Sep 1–2)**: Unified 6 canonical item types (`Login`, `Secure Note`, `Card`, `Identity`, `Email Alias`, `Authenticator`); packaged `Kloak.app` and fixed ad-hoc `launchd` error code `163`.
- **`193f8c8` / `d26733c` / `328cef6` (Sep 4–5)**: Dual-channel HTTP (`127.0.0.1:53152`) + Native Messaging IPC; closed Shadow DOM popup; fixed `285px` extension focus oscillation bug and `gemini.google.com` phishing false positive (`e62fcda`).
- **`5955e51` / `9d321ea` (Sep 5–7)**: Persisted Touch ID Keychain envelope across launches; compiled Apple Icon Composer `AppIcon.icon` via `actool` into `AppIcon.icns` + `Assets.car` for macOS Dock rendering.
- **`ad0f935` / `7dd62b7` (Sep 7)**: Raycast Store author/changelog compliance; stripped development `"key"` from Chrome Web Store `manifest.json`; added multi-step Onboarding Wizard (`7eca4c0`).

## Phase 2: Keychain Filtering, OAuth & Chrome Store Privacy (`Sep 8 – Sep 22, 2026`)
- **`cbe3b42` -> `93c3156` (Sep 8–18)**: Eliminated repeated macOS Keychain authorization dialogs, fixed `errSecParam -50`, stripped Chrome Safe Storage / iCloud numeric DSIDs / certificates / dev server tokens during Keychain import.
- **`cdc157e` / `3d3686d` (Sep 13–19)**: Resolved Raycast Store review feedback and 6-screenshot metadata cap (`5` unique screenshots).
- **`d6055f9` -> `3dafad3` (Sep 19–22)**: Launched Chrome Web Store listing and live GitHub Pages Privacy Policy portal (`docs/`), fixing the *Purple Nickel* privacy disclosure rejection (`4bc690d`, `3dafad3`).

## Phase 3: Windows Port, Global HotKey, `JEV AI` & iCloud (`Sep 30 – Oct 27, 2026`)
- **`a4d198f` / `214e24d` (Sep 30)**: Shipped Electron Windows port (`packages/windows-app`) + GitHub Actions CI (`windows-build.yml`) generating NSIS & portable executables.
- **`52c635c` -> `f91b1e5` (Oct 4–8)**: Built system-wide `⌘\` Accessibility Quick Autofill overlay with Carbon `EventHotKeyRef`, ISO backslash (`keyCode 42`), custom shortcut recorder, and Raycast integration.
- **`686f565` (Oct 7)**: Upgraded Threat Shield with Damerau-Levenshtein + QWERTY keyboard adjacency while eliminating false-positive warnings on `opera.com`.
- **`b5e4c02` / `de70490` (Oct 11)**: Fixed macOS sandboxing/import error `257`, added `.1pux` zip extraction, auto-delimiter detection, and `NSFileCoordinator` iCloud materialization.
- **`7dcb5e5` -> `c023bc1` (Oct 16–20)**: Built `JEV AI` multi-mode favicon classifier (Spotify stencil cutout, LinkedIn brand plate, light/dark adaptability) and ported it to the browser extension.
- **`0bb9a91` / `b4d10c0` / `224f152` (Oct 21–22)**: Released `v1.1.0` with `.dmg` HiDPI Retina installer, in-app GitHub auto-updater, floating auto-hiding website navbar, and secondary-device iCloud vault discovery.

## Phase 4: Hardware Keys, Bento UI, Sessions & `KloakHelper` (`Nov 2 – Nov 29, 2026`)
- **`58c55d8` / `3e05078` (Nov 2–11)**: Auto-save form submission banner & standalone vault unlock from browser popup/sidepanel even when desktop GUI is closed.
- **`d717132` / `103d75f` (Nov 11–25)**: Japanese Bento in-page autofill popup, contextual TOTP filler, and interactive recovery code tracker (`usedRecoveryCodes`).
- **`3de9fb4` / `3a1fd2f` (Nov 16)**: Physical IOHID (`0xF1D0`) FIDO2 hardware key check preventing false enrollment; activity-based auto-lock reset; persistent Password Health ignore list.
- **`522f31b` / `58d0187` / `64cbfae` (Nov 17–21)**: Bumped Chrome Web Store `1.2.0` -> `1.2.1` and resolved bi-directional lock sync + Chrome Private Network Access (`PNA`) CORS headers.
- **`936253b` / `90ed867` / `a0a59cb` (Nov 29)**: **Core Architectural Split** into headless `KloakHelper` LaunchAgent + `Kloak.app` RPC client; eliminated phantom session alerts, closed-tab ghosts, sign-in banner collisions, and popup full-screen flicker.

## Phase 5: Quick Autofill Polish, Mobile LAN Sync, Droppy Web & CWS `v1.3` (`Nov 30 – Dec 10, 2026`)
- **`7a04a43` -> `fdc2b31` (Nov 30–Dec 2)**: Menu-bar icon anchoring (`52b1f05`), Spacebar / arrow keyboard navigation (`61b19a3`), and resolved Quick Autofill cross-direction resize & accidental Details auto-open (`fdc2b31`).
- **`ce1125f` / `e2eb55f` (Dec 1–2)**: Cleared stuck card spotlight states in `popup.ts` and isolated per-tab vs per-store (`cookieStoreId`) multi-tab session banners.
- **`81ed2af` -> `e7ddc57` (Dec 7)**: Added native iOS App (`KloakAutoFill`), Kotlin Android App with Android 11+ **Gboard inline keyboard suggestions** (`5e90c59`), encrypted `kloak-lan-v1` LAN sync, and **F-Droid (`v1.2.2`)** reproducible recipe (`7c20961`).
- **`800f800` -> `e8ee4db` (Dec 7–8)**: Replaced promotional graphics with real app captures (`d15ec7d` aligned Password Health dark glass filter tabs); rebuilt website in `getdroppy.app` obsidian architecture with WebCrypto `GradientAscii`, `VariableProximity`, `TextPressure`, `DecryptedText`, `SpecularButton`, hybrid navbar, and `AppleCarouselStage`.
- **`14a0d76` / `9e0c8ea` (Dec 9–10)**: Packaged Chrome Web Store **`v1.3`** with `alarms`/`cookies`/`notifications` privacy justifications, removed competitor keyword list after **Yellow Argon** rejection, drafted <1000-character appeal note, and assembled `knowledge-base/`.
