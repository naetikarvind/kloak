# macOS Native App & Standalone Helper (`Kloak.app` + `KloakHelper`)

The flagship Kloak desktop client is a **Swift 6.0 / SwiftUI + AppKit** application targeting **macOS 14+** ([`Package.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Package.swift)), engineered around Apple's translucent **Liquid Glass** aesthetic and backed by an always-on headless LaunchAgent daemon (`KloakHelper.app`).

---

## 1. Split Process Ownership (`Kloak.app` vs `KloakHelper`)

- **[`KloakHelper.app`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakHelper/HelperMain.swift)**:
  - Runs as a background-only accessory (`NSApp.setActivationPolicy(.accessory)`) registered as a LaunchAgent via [`HelperInstaller.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/HelperInstaller.swift).
  - Owns `VaultStore`, `ICloudSyncService`, `LanSyncService` (`_kloak-sync._tcp` on `53154`), `SessionMonitorService`, native messaging host installation (`installNativeMessagingManifests`), and `IPCServer` (`~/.kloak/kloak.sock` + `127.0.0.1:53152`).
- **[`Kloak.app`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/KloakApp.swift)**:
  - Connects as a lightweight RPC client (`VaultStore.shared.isClientMode = true` via [`VaultStore+HelperClient.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/VaultStore+HelperClient.swift)).
  - Coordinates dynamic window geometry across modes using [`WindowSizeManager.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/WindowSizeManager.swift):
    - `unlock` (`460 x 580`), `setup` (`620 x 680`), `vaultItems` (`1120 x 740`), `vaultThreePaneExpanded` (`1280 x 760`), `vaultCombine` (`1240 x 760`), `vaultDuplicates` (`1120 x 750`), `vaultSettings` (`980 x 760`), `vaultGenerator` (`900 x 700`), `vaultImport` (`960 x 720`).

---

## 2. Core User Flows & Views

### Onboarding & Keychain / Cloud Setup
- [`SetupView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/SetupView.swift) & [`OnboardingAccountConnectSheet.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/OnboardingAccountConnectSheet.swift):
  - Places Apple Keychain import & Cloud account connections (OAuth 2.0 PKCE via [`OAuthManager.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/OAuthManager.swift) and `ASWebAuthenticationSession`) directly in Step 1 alongside multi-source auto-merge and optional FIDO2 hardware key enrollment ([`HardwareSecurityKeyService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/HardwareSecurityKeyService.swift)).
- [`UnlockView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/UnlockView.swift):
  - Supports Master Password, Touch ID (`BiometricAuth.swift` + `KeychainManager.swift`), FIDO2 security keys (`0xF1D0`), secondary-device iCloud vault discovery (`ICloudSyncService.swift`), and a guarded 1-click Reset Vault option.

### Workspace, Password Health, Combine & Duplicates
- **Finder-Style Navigation**: [`SidebarView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/SidebarView.swift), [`ItemListView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/ItemListView.swift), and [`ItemDetailView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/ItemDetailView.swift) provide responsive 3-column browsing across canonical item types (`Login`, `Secure Note`, `Payment Card`, `Identity`, `Email Alias`, `Authenticator`), folders, favorites, Trash, live 2FA ring timers ([`TOTPRingView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/TOTPRingView.swift)), and inline recovery code tracking.
- **Password Health ([`PasswordHealthView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/PasswordHealthView.swift))**:
  - Audits reused passwords, weak/short passwords, and logins missing 2FA (cross-referencing [`TwoFADirectoryService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/TwoFADirectoryService.swift) and standalone TOTP entries).
  - Supports persistent per-issue Ignore/Unignore (`ignoredHealthIssueIds` saved in VaultSettings) and direct `Merge` triggers.
- **Smart Credential Combiner ([`CombineCredentialsView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/CombineCredentialsView.swift))**:
  - Powered by [`CredentialCombinerService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/CredentialCombinerService.swift) and [`SmartCredentialUnderstander.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/SmartCredentialUnderstander.swift), consolidates fragmented logins + separate authenticator tokens + plain-text recovery code notes into unified entries (`Strong Match` / `Smart Suggestion` tiers).
- **Duplicate Manager ([`DuplicateManagerView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/DuplicateManagerView.swift) & [`DuplicateDetectorService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/DuplicateDetectorService.swift))**:
  - Normalizes domains/titles/usernames to detect and resolve exact or near-duplicate entries both in-vault and during imports ([`ImportDuplicateResolverSheet.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/ImportDuplicateResolverSheet.swift)).
- **Session Watch ([`SessionMonitorView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/SessionMonitorView.swift))**:
  - Aggregates active browser and OAuth sessions with TTLs, expiry alerts, and one-click re-authentication triggers.

---

## 3. System-Wide Global HotKey (`⌘\`) & Quick Autofill Panel

Engineered via [`AccessibilityAutofillService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/AccessibilityAutofillService.swift) and [`AccessibilityAutofillPanel.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/UI/AccessibilityAutofillPanel.swift):

- **Global Shortcut**: Carbon `EventHotKeyRef` (signature `'KLOA'`) registers both standard US Backslash (`keyCode 42`) and ISO layout equivalents with customizable modifier bindings in Settings (default `⌘\`).
- **Context Detection (`ActiveContextService.swift`)**: Reads frontmost macOS app bundle ID, window title, and focused AXUIElement hierarchy (via `AXIsProcessTrusted`) to rank matching vault items.
- **Borderless Resizable `NSPanel`**:
  - Window metrics (`QuickAutofillLayoutMetrics`): `minWidth: 340`, `minHeight: 340`, `defaultWidth: 360`, `defaultCompactHeight: 515`, `lockedHeight: 340`, `horizontalGridMinWidth: 540`, `splitMinWidth: 620`, `recommendedSplitWidth: 760`.
  - Uses `styleMask: [.nonactivatingPanel, .borderless, .fullSizeContentView]` with a custom 8-edge/corner `PanelResizeEdgeOverlay` so any edge or diagonal corner drags smoothly while hovering above target apps.
  - Supports **Menu Bar Icon Anchoring** (`menuBarAnchorProvider`, [`MenuBarView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/MenuBarView.swift)), Spacebar (`keyCode 49`) to expand All Items, keyboard arrow navigation, explicit Details Inspector toggle (only rendered at `width >= 620` when `isInspectorOpen == true`), and synthetic fill modes (`all`, `usernameOnly`, `passwordOnly`, `totpOnly`).

---

## 4. `JEV AI` 5-Mode Favicon Engine & App Updates

- **[`LogoService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/LogoService.swift) & [`FaviconView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/UI/FaviconView.swift)**:
  - **JEV AI (Just-Enough Vision)** inspects downloaded favicon pixels to classify logos into **5 rendering modes**: `standard`, `fullBleed`, `coloredSquircle`, `circleAdapted`, and `brandPlate` (ensuring dark silhouettes like GitHub or Apple never vanish on dark Liquid Glass cards, while colorful badges like Spotify retain clean proportions).
  - Multi-stage lookup pipeline: Domain/Brand inference -> `apple-touch-icon` (`180x180`) -> Google Favicon V2 (`128x128`) -> gradient brand glyph fallback.
- **[`UpdaterService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/UpdaterService.swift) & [`UpdateSheet.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Views/UpdateSheet.swift)**:
  - Checks GitHub Releases for newer `.dmg` / `.app` builds with in-app changelog preview and download handoff.
