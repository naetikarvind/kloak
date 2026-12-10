# Problems & Solutions: macOS Signing, Keychain, iCloud & App Icons

Deep postmortems of macOS OS-level integration blockers encountered while building an unsigned/ad-hoc distributable SwiftUI + AppKit security app outside the sandboxed Mac App Store.

---

## 1. Ad-Hoc Code Signing `launchd` Spawn Error `163` (`0ce080d`, `build-app.sh`)
- **Problem**: Launching the packaged `Kloak.app` bundle (and later `KloakHelper.app`) failed immediately with macOS `launchd` spawn error `163` (`AMFI` / code signature validation failure).
- **Root Cause**: Ad-hoc signing (`codesign --sign -`) combined with restricted provisioning entitlements (`AppIdentifierPrefix` or temporary-exception capabilities) causes macOS AMFI to reject the bundle unless backed by an Apple Developer provisioning profile, and leftover extended attributes (`com.apple.quarantine`) corrupt ad-hoc seals.
- **Solution**:
  - Updated [`build-app.sh`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/build-app.sh#L74-L92) to strip restricted entitlements, run `xattr -cr` before signing, sign standalone `KloakHelper.app` first (`=designated => identifier "com.kloak.helper"`), embed it into `Kloak.app/Contents/Helpers/`, and sign `Kloak.app` cleanly **without `--deep`** so the helper's designated identifier requirement stays intact.

---

## 2. Repeated macOS Keychain Prompts, `errSecParam -50` & Noise Import (`cbe3b42` -> `93c3156`)
- **Problem**:
  1. Importing Apple Keychain passwords triggered **dozens of consecutive OS password prompts**, threw `errSecParam (-50)`, and flooded vaults with system garbage (Safari AutoFill tokens, Chrome/Brave Safe Storage master keys, iCloud numeric DSID tokens, localhost dev server entries, Apple developer certificates, and duplicate `"Kloak — ..."` self-entries).
  2. Touch ID / Vault Key storage prompted users again after every ad-hoc rebuild.
- **Root Cause**:
  - Calling `SecItemCopyMatching` broadly across generic passwords hit system/application-private entries protected by strict ACLs, triggering OS modal dialogs one item at a time.
  - Missing attribute filters in Keychain queries caused `errSecParam -50` when mixed item classes were requested in one call.
  - Storing Touch ID `VaultKey` without explicit `SecAccessCreate("Kloak", ...)` bound ACLs tightly to a single binary CDHash that invalidated on rebuild.
- **Solution ([`KeychainManager.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/KeychainManager.swift))**:
  - Scoped Keychain import strictly to **Internet Passwords (`kSecClassInternetPassword`)** and purged generic app storage, API keys, app bundle IDs, numeric DSID tokens, certificates, and dev server secrets (`a11fdf9`, `5fe84b8`, `a61093c`).
  - Stripped recursive `"Kloak — "` prefixes during title normalization (`stripKloakPrefixes`).
  - Wrapped biometric Keychain storage (`storeKey`) with `SecAccessCreate("Kloak" as CFString, nil, &access)` and partitioned GUI (`master_key_envelope`) vs Helper (`helper_master_key_envelope`) accounts (`9d321ea`, `93c3156`), plus cleanup of legacy ad-hoc envelopes during `build-app.sh`.

---

## 3. File Permission Error `257` & Unmaterialized iCloud Vaults (`b5e4c02`, `de70490`)
- **Problem**: Users importing exports or syncing vaults stored in iCloud Drive (`~/Library/Mobile Documents/com~apple~CloudDocs/Kloak/vault.kloak`) hit macOS Cocoa error code **`257`** (`NSFileReadNoPermissionError` / unmaterialized cloud placeholder `.vault.kloak.icloud`).
- **Root Cause**: Cloud-backed files exist as stub placeholders until macOS file coordination forces download/materialization, and security-scoped URLs require active `startAccessingSecurityScopedResource()` paired with coordinated reading.
- **Solution**:
  - Integrated `NSFileCoordinator` cloud materialization alongside a POSIX fallback reader (`de70490`) and explicit security-scoped bookmark handling inside [`ICloudSyncService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/ICloudSyncService.swift) + import pipelines, plus automatic vault discovery when setting up secondary Macs (`224f152`).

---

## 4. Apple Icon Composer (`AppIcon.icon`) Not Rendering in macOS Dock (`3098d72`, `5955e51`)
- **Problem**: Placing Apple's modern multi-layer Icon Composer `AppIcon.icon` directly into the `.app` Resources resulted in a blank/generic executable icon in macOS Dock & Finder, or missing glowing inner K emblem layers.
- **Root Cause**: macOS Dock and Finder resolve app icons from compiled **`Assets.car`** and **`AppIcon.icns`** assets emitted by `xcrun actool`, not raw uncompiled `.icon` source folders alone — especially on ad-hoc SwiftPM/XcodeGen builds.
- **Solution ([`build-app.sh`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/build-app.sh#L50-L70))**:
  - Executed `xcrun actool "$MACOS_APP_DIR/AppIcon.icon" --compile "$target_bundle/Contents/Resources" --platform macosx --minimum-deployment-target 14.0 --app-icon AppIcon` directly during bundle assembly, preserving both compiled `Assets.car` + `AppIcon.icns` AND `AppIcon.icon` across both `Kloak.app` and `KloakHelper.app` (`5955e51`).

---

## 5. Forced-Unwrap Crash, Semaphore Deadlock & `isClientMode` Split (`16e350f`, `936253b`)
- **Problem**:
  - Clicking items with malformed/relative URL strings caused a SwiftUI crash in `ItemDetailView`, while synchronous IPC calls blocking `MainActor` could deadlock.
  - Quitting `Kloak.app` killed the browser extension's connection to the vault.
- **Solution**:
  - Removed unsafe URL forced-unwraps, dispatched IPC handlers cleanly off-main-actor where needed (`6592f8d`, `16e350f`), resolved Swift 6 `Sendable` warnings (`842cecd`), and extracted core daemon ownership into standalone **`KloakHelper.app`** (`936253b`).
