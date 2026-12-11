# Kloak Knowledge Base

> Complete architectural documentation, platform deep dives, historical chronicle, and bug-to-resolution engineering catalog for the **Kloak Local-First Password Manager Ecosystem** (`v1.3`).

This knowledge base synthesizes the complete engineering history of Kloak across **413 development iterations** and **267+ commits** (August 24 – December 10, 2026) into an organized technical reference covering how Kloak works across every layer and every challenge solved along the way.

---

## Directory Structure

```text
knowledge-base/
├── README.md                                  # You are here
├── 01-architecture/
│   ├── system-overview.md                     # Monorepo topology, KloakHelper split & data flow
│   ├── cryptography-and-vault.md              # Envelope encryption, KDF, Keychain, FIDO2, TOTP & schema
│   ├── ipc-and-native-messaging.md            # UDS, localhost PNA HTTP-RPC, Native Messaging & lock sync
│   └── lan-sync-protocol.md                   # kloak-lan-v1 mDNS, X25519/HKDF pairing & deterministic merge
├── 02-platforms/
│   ├── macos-app-and-helper.md                # SwiftUI Liquid Glass UI, KloakHelper, Global Hotkey & JEV AI
│   ├── browser-extension.md                   # MV3 v1.3, Shadow DOM autofill, 4-pane popup, SessionGuardian
│   ├── mobile-ios-and-android.md              # iOS ASCredentialProvider, Android AutofillService/Gboard, F-Droid
│   ├── core-daemon-cli-and-peers.md           # @kloak/core, @kloak/daemon, CLI, parsers, Raycast & Windows
│   └── website-and-privacy-pages.md           # React/Vite showcase, WebCrypto ASCII, Privacy Policy Portal
├── 03-problems-and-solutions/
│   ├── overview-timeline.md                   # Chronological milestone & iteration map (Aug – Dec 2026)
│   ├── macos-signing-keychain-and-icons.md    # Error 163 ad-hoc codesign, Keychain DSID/prompts, iCloud 257, AppIcon.icon
│   ├── macos-autofill-panel-and-ui.md         # Carbon HotKey/TCC, Quick Autofill resize/anchor bugs, Health UI
│   ├── browser-extension-and-sessions.md      # 285px oscillation, spotlight stickiness, tab-isolated sessions, lock sync
│   ├── security-parsers-and-favicons.md       # Phishing false positives, IOHID hardware keys, parsers, JEV AI contrast
│   └── distribution-and-store-reviews.md      # Chrome Web Store rejections (Purple Nickel, Yellow Argon), Raycast, F-Droid
├── 04-operations-and-releases/
│   ├── chrome-web-store-v1.3.md               # MV3 packager, 1280x800 screenshots, privacy disclosures & appeal
│   └── build-test-and-release.md              # Test suites, macOS .app/.dmg build, Windows CI & GitHub Pages
└── 05-code-quality-and-security/
    └── full-codebase-audit-2026-12.md         # Full 10-package audit: unauthenticated IPC, stored XSS, fake FIDO2/biometric gates, dead settings
```

---

## Ecosystem at a Glance

Kloak is built as an **offline-first, zero-cloud-required password ecosystem** centered around a single encrypted on-disk vault (`~/.kloak/vault.kloak`) with local sub-millisecond IPC bridges to native apps, browsers, command-line workflows, and peer mobile devices over encrypted LAN.

| Package | Path | Language / Stack | Primary Responsibility |
| :--- | :--- | :--- | :--- |
| **Core** | [`packages/core/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core) | TypeScript / Node.js | Vault encryption, `VaultManager`, CSPRNG generator, 10+ import parsers, `SessionCoordinator`, `kloak-lan-v1` protocol & deterministic vault merge |
| **Daemon & CLI** | [`packages/daemon/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/daemon) | TypeScript / Node.js | Cross-platform JSON-RPC IPC server (`~/.kloak/kloak.sock` & `127.0.0.1:53152`), WebExtensions Native Messaging host, LAN sync server, interactive CLI |
| **macOS App & Helper** | [`packages/macos-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app) | Swift 6.0 / SwiftUI + AppKit (`macOS 14+`) | Native Liquid Glass desktop vault (`Kloak.app`), standalone `KloakHelper` LaunchAgent daemon, Carbon Global HotKey & AX Quick Autofill Popup, Session Watch, Password Health, iCloud sync, `JEV AI` favicon engine |
| **Browser Extension** | [`packages/browser-extension/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension) | TypeScript / MV3 (`v1.3`) | Closed Shadow DOM in-page autofill/generator/alias overlay, 4-pane Popup & Docked Side Panel, `SessionGuardian`, AI Threat Shield (TLS/RDAP/Typosquatting) |
| **iOS App & AutoFill** | [`packages/ios-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app) | SwiftUI + `AuthenticationServices` | Native iOS vault client, App Group (`group.app.kloak.mobile`) container, `KloakAutoFill` extension (`ASCredentialProviderViewController`), LAN sync client |
| **Android App & F-Droid** | [`packages/android-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app) | Kotlin / Jetpack (`Android 11+` inline API) | Native Android vault, `KloakAutofillService` with Gboard `InlineSuggestionUi` strip, `BiometricPrompt`, `kloak-lan-v1` X25519 client, F-Droid recipe (`v1.2.2`) |
| **Raycast Extension** | [`packages/raycast-extension/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/raycast-extension) | React / TypeScript (`@raycast/api`) | Instant launcher vault search, TOTP/credential copy & paste, password generator, import/export, lock trigger |
| **Windows App** | [`packages/windows-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/windows-app) | Electron 31 + React/Vite | Windows desktop port backed by `@kloak/core` & `@kloak/daemon`, NSIS installer + portable `.exe` via GitHub Actions |
| **Website & Privacy** | [`packages/website/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website) | React / TypeScript / Vite | Product showcase (`naetikarvind.github.io/kloak/`) deployed to [`docs/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/docs) + standalone Chrome Web Store Privacy Policy portal |
| **Test Suite** | [`packages/tests/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/tests) | Node Test Runner (`tsc` + `node --test`) | 10 automated test suites covering crypto, generator, hardware keys, IPC, LAN sync, merger, parsers, sessions, TOTP, and `VaultManager` |

---

## Quick Navigation by Topic

- **How Kloak Works End-to-End**: Start with [`System Overview`](01-architecture/system-overview.md), then explore [`Cryptography & Vault`](01-architecture/cryptography-and-vault.md), [`IPC & Native Messaging`](01-architecture/ipc-and-native-messaging.md), and [`LAN Sync Protocol`](01-architecture/lan-sync-protocol.md).
- **Platform Internals**: Dive into [`macOS App & Helper`](02-platforms/macos-app-and-helper.md), [`Browser Extension`](02-platforms/browser-extension.md), [`iOS & Android`](02-platforms/mobile-ios-and-android.md), [`Core, Daemon, CLI, Raycast & Windows`](02-platforms/core-daemon-cli-and-peers.md), and [`Website & Privacy Pages`](02-platforms/website-and-privacy-pages.md).
- **Problems Faced & Engineering Fixes**: Read the [`Overview Timeline`](03-problems-and-solutions/overview-timeline.md) or jump straight into deep-dive postmortems on [`macOS Signing, Keychain & Icons`](03-problems-and-solutions/macos-signing-keychain-and-icons.md), [`Quick Autofill Panel & UI`](03-problems-and-solutions/macos-autofill-panel-and-ui.md), [`Browser Extension & Sessions`](03-problems-and-solutions/browser-extension-and-sessions.md), [`Security, Parsers & Favicons`](03-problems-and-solutions/security-parsers-and-favicons.md), and [`Store Reviews & Distribution`](03-problems-and-solutions/distribution-and-store-reviews.md).
- **Shipping & Store Compliance**: See [`Chrome Web Store v1.3`](04-operations-and-releases/chrome-web-store-v1.3.md) and [`Build, Test & Release`](04-operations-and-releases/build-test-and-release.md).
- **Code Quality & Security**: See [`Full Codebase Audit (Dec 2026)`](05-code-quality-and-security/full-codebase-audit-2026-12.md) — a complete findings-first review of all ten packages, led by an unauthenticated local IPC trust boundary that needs fixing first.
