# Full Codebase Analysis & Security Audit (December 2026)

> A complete, package-by-package review of all ~84,000 lines across the ten `packages/*` workspaces, performed by parallel deep-read analysis of every source file (excluding `node_modules`, build output, and generated assets). This supplements the architectural documentation in `01-architecture/` and `02-platforms/` with a findings-first view: what's wrong, how bad it is, and what to do about it.

---

## How to read this document

Findings are tagged **CRITICAL / MODERATE / MINOR / NOTE**:

- **CRITICAL** — breaks the security model (auth bypass, data exfiltration, credential leak, supply-chain risk) or silently fails in a way the user is actively misled by.
- **MODERATE** — a real bug or weakness with a plausible but narrower exploitation path, or a correctness bug with user-visible impact.
- **MINOR** — code-quality/consistency issue with low direct risk.
- **NOTE** — observation, documentation mismatch, or intentional tradeoff worth recording.

Line numbers are as of commit `6dd5c2d` (the tip at the time of this audit) and will drift as the code changes.

---

## Executive Summary

Kloak's cryptographic core (`@kloak/core`, `CryptoEngine.swift`, `KloakCrypto.kt`, the `kloak-lan-v1` LAN protocol) is genuinely well-built: correct primitives, `timingSafeEqual` where it matters most, a byte-identical protocol faithfully re-implemented across TypeScript/Swift/Kotlin, and real RFC test-vector coverage. The problem is everything *around* that core: **the trust boundary that is supposed to gate access to it is missing almost everywhere it needs to exist.**

The single most important finding is structural and appears **twice, independently, in two different languages**: both the TypeScript daemon (`packages/daemon`, used by Windows/Raycast/CLI/browser extension) and the Swift `KloakHelper` (used by macOS/Quick Autofill) run a local JSON-RPC server on a loopback TCP port and/or Unix socket with **no caller authentication at all**, and both send `Access-Control-Allow-Origin: *` with Private Network Access headers enabled. Any process on the machine — or any website the browser has granted PNA permission to — can call `vault.getItems`, `vault.export`, `vault.unlock` (no rate limit), `vault.autofill`, or `vault.create` (destructive overwrite) directly. This is not a theoretical weakness; it is a working exploitation path against a password manager's entire reason for existing, and it undermines every other control described in `01-architecture/cryptography-and-vault.md`.

Beyond that, several features that are marketed or UI-presented as security controls do not actually do what they claim:
- **Hardware security key unlock (macOS)** ignores the submitted hardware secret entirely and silently falls back to biometrics.
- **Biometric unlock (iOS & Android)** is a UI-level yes/no gate, not cryptographically bound to the key material — it doesn't use `SecAccessControl`/`setUserAuthenticationRequired`, so any code path that skips the prompt still gets the key.
- **The "Threat Shield" email alias feature (daemon)** is a non-functional stub that hardcodes a personal Gmail address as the forwarding target and unconditionally reports a connected account that doesn't exist.
- **Auto-lock and clipboard-auto-clear settings on mobile, and the clipboard-clear setting on Windows**, are persisted and shown in Settings UI but never actually enforced.
- **The "Wipe Vault" button in the Windows app** calls a method that doesn't exist, no-ops silently, and tells the user it succeeded.

There's also a likely supply-chain issue (a `.pem` private key committed to git next to a `.crx`), a stored-XSS path in the browser extension that chains into vault exfiltration, and a hand-rolled non-constant-time X25519 implementation on Android where every other platform uses a vetted library.

None of this was fixed as part of this audit — it's analysis only, per scope. See **Remediation Priority Order** at the end.

---

## Critical Findings

### C1. Unauthenticated local IPC server — present in *both* the TypeScript daemon and the Swift macOS Helper

| | |
|---|---|
| **Where** | `packages/daemon/src/ipc/socket-server.ts:120-174` (TCP `127.0.0.1:53152` + `~/.kloak/kloak.sock`) and `packages/macos-app/Sources/KloakApp/Services/IPCServer.swift:588-1756` (same port, same socket) |
| **Impact** | Any local process, or any browser tab with Private Network Access permission, can call the full RPC surface — `vault.getItems`, `vault.getItem`, `vault.export` (plaintext dump while unlocked), `vault.unlock` (no rate limiting → online brute force of the master password), `vault.changeMasterPassword`, `vault.create` (silently overwrites an existing vault, no "does one already exist" check) |
| **Root cause** | Neither implementation checks a token, shared secret, or request origin before dispatching. Both unconditionally send `Access-Control-Allow-Origin: *` and `Access-Control-Allow-Private-Network: true`. |
| **Test gap** | `packages/tests/src/ipc.test.ts` only calls `server.dispatch()` in-process — the actual HTTP/CORS listener is never exercised by a test, so this has no regression guard. |

This is the single highest-priority fix in the codebase. It affects every platform that talks to either daemon (Windows, Raycast, CLI, browser extension via native messaging + the loopback HTTP fallback, and all of macOS/Quick Autofill).

### C2. `vault.autofill` has no site-binding check — chains with C1 into full credential injection

**Where**: `packages/macos-app/Sources/KloakApp/Services/AccessibilityAutofillService.swift:513-526`, dispatched via `IPCServer.swift:998-1041`.

`performAutofill` resolves its injection target from "whatever application is currently frontmost" — it never checks that the frontmost window's domain matches the credential's bound site. Combined with C1, any unauthenticated local caller can invoke `vault.autofill` with an arbitrary item ID and have Kloak keystroke-inject that username/password/TOTP into whatever the user currently has focused. This is a complete credential-exfiltration primitive, not just an information-disclosure issue.

### C3. Browser extension signing private key committed to git

**Where**: `packages/browser-extension.pem` (tracked in git, not `.gitignore`d) sits alongside `packages/browser-extension.crx`. `manifest.json:5` still embeds a public key despite the knowledge base's claim (commit `ad0f935`, Sep 7) that a dev `"key"` was stripped.

If this `.pem` is the real Chrome Web Store signing key, anyone with read access to this repository can forge signed updates to the published extension. This needs confirmation (is this a throwaway dev key or the real CWS key?) before deciding on rotation, but the fact that a private key of any kind is committed at all is itself the finding.

### C4. Stored XSS in the browser extension → vault exfiltration

**Where**: `packages/browser-extension/src/content.ts:1685` (`item.username` into `card.innerHTML`, unescaped) and the auto-save path at `:2701-2706`, which reads `username` straight from a live form field on an arbitrary page.

A malicious site can set a login form's username field to an HTML/script payload, trigger Kloak's save-vault-item prompt, and once saved, every future render of that item's autofill card executes attacker JavaScript inside the content script's privileged context — which has `chrome.runtime.sendMessage` access to `GET_CREDENTIALS`/`SEARCH_VAULT`. The same unescaped-`innerHTML` pattern recurs in `popup.ts:1156,1242,3118-3389` and `sidepanel.ts:152-280` (lower risk there, since those surfaces aren't directly reachable from a hostile page, but still bad practice for anything import- or LAN-sync-derived).

### C5. "Hardware security key" unlock on macOS doesn't implement FIDO2 — and ignores the secret it's given

**Where**: `packages/macos-app/Sources/KloakApp/Services/HardwareSecurityKeyService.swift` (whole file), dispatched via `IPCServer.swift:1285-1306`.

`getConnectedKeys()` only checks whether a USB/HID device with usage page `0xF1D0` is plugged in — there is no challenge/assertion exchange, no public-key binding. Worse, the `vault.unlockWithHardwareKey` handler **ignores the submitted `hardwareSecret` parameter entirely** and just calls `store.unlockWithBiometrics() || store.isUnlocked`. A user who configures "hardware-key-only" unlock gets no actual cryptographic verification from their key at all.

### C6. Biometric unlock on iOS and Android is a UI gate, not a cryptographic one

**Where**: iOS — `SharedVaultStorage.swift:170-194` stores the vault key under `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` with **no `SecAccessControl` biometry policy**; `MobileVaultStore.swift:141-163`'s `unlockWithBiometrics` runs `LAContext.evaluatePolicy` as a yes/no check, then reads the Keychain item directly regardless. Android — the AndroidKeyStore AES key is created without `.setUserAuthenticationRequired(true)` (`VaultStorage.kt:146-161`), and `BiometricPrompt.authenticate()` is called with no `CryptoObject` (`AutofillAuthActivity.kt:151-168`) — the prompt result and the key-unwrap are connected only by app logic, not by the OS.

Any code path (a bug, or a jailbroken/rooted device) that calls the underlying key-loader directly bypasses Face ID/Touch ID/fingerprint entirely. iOS additionally has a silent, unconditional (not DEBUG-gated) fallback that writes the raw vault key to a flat file if `SecItemAdd` fails (`SharedVaultStorage.swift:187-194`).

### C7. "Threat Shield" alias feature hardcodes a personal email and fakes account connection status

**Where**: `packages/daemon/src/ipc/socket-server.ts:479` (`shield.generateProtectedAlias`) and `:508` (`shield.getConnectedAccount`).

`forwardTo` is hardcoded to a personal Gmail address, and `getConnectedAccount` unconditionally reports `shieldEnabled: true` with a connected Google account that doesn't exist. This feature is not implemented — it silently routes every generated email alias to one fixed personal address and lies to the UI about account/connection state. Shipping this as-is both leaks the user's browsing/signup intent (which sites they're aliasing) to that one address and misrepresents a security feature as working when it isn't.

### C8. Hand-rolled, non-constant-time X25519 on Android

**Where**: `packages/android-app/.../crypto/X25519.kt:29-107` — a Montgomery ladder over `java.math.BigInteger` with a key-dependent `if (swap != 0)` branch and non-constant-time `mod`/`modPow`.

Functionally correct (it passes the RFC 7748 test vector in `KloakCryptoUnitTest.kt:14-23`), but BigInteger arithmetic and data-dependent branching are not constant-time, which risks a timing side channel leaking the LAN-pairing private key to a network-adjacent attacker. Every other platform (iOS/macOS) uses CryptoKit's vetted `Curve25519` implementation instead of hand-rolled math.

---

## Moderate Findings

| # | Area | Finding |
|---|---|---|
| M1 | Daemon | `platform.ts:281,304-305,308,315,327,379` and `native-messaging/host.ts:304` build shell commands via `execSync` template-string interpolation instead of `execFileSync` with an argument array. If `daemonEntry`/`appPath`/`homeDir`/`vaultDir` ever contain a shell metacharacter, this is command injection with the user's own privileges. `platform.ts:106` has the same class of issue writing `vaultDir` unescaped into a systemd unit file. |
| M2 | Daemon / core | No public-suffix-list: `parsers/merger.ts:49-52,114-122`, `understander.ts:49-52,110-112`, and `storage/vault-manager.ts:390-416` (autofill URL matching) hardcode ~10-15 known multi-label TLDs. Any domain under an unlisted suffix (`gov.au`, `github.io`, etc.) gets truncated to the wrong eTLD+1, risking incorrect account grouping or autofill matching. |
| M3 | Daemon | OAuth refresh (`session/session-monitor.ts:465-496`) POSTs the stored `refreshToken` to `item.oauth.tokenUrl` with no scheme check — a vault item whose token URL was imported/edited to `http://` leaks the refresh token in cleartext. |
| M4 | macOS | `VaultStore.swift:149-327` `createVault`, reachable via unauthenticated `vault.create` IPC (see C1), has no "vault already exists" guard and unconditionally overwrites. |
| M5 | macOS | `UpdaterService.swift:226-230` downloads DMG/PKG over HTTPS from GitHub Releases and calls `NSWorkspace.shared.open()` with no checksum/signature verification beyond ad-hoc Gatekeeper — a release-pipeline compromise becomes client-side code execution for every user with auto-update on. |
| M6 | macOS / LAN | `LanSyncService.swift:359-421` pairing is gated only by a 6-digit code (~20 bits) with no attempt-rate-limit inside the 180s TTL. Android's pairing acceptor has the same gap. |
| M7 | macOS | `HelperInstaller.swift:57-80` ships a `cwd`-relative dev-fallback helper-bundle path with no `#if DEBUG` guard in the production installer — if an attacker controls the launch working directory, their binary gets copied in and run as the privileged Helper. |
| M8 | Mobile | `autoLockMinutes` and `clearClipboardSeconds` are modeled and persisted in settings on **both** iOS and Android (`VaultModels.swift:631-633,670-703`, `MobileVaultRepository.kt:55-56`) but are never read or enforced anywhere — confirmed by repo-wide grep. The vault only locks via the manual button. |
| M9 | Mobile | TOTP codes are copied to the unscoped system clipboard with no expiry/sensitivity flag on either platform (`CredentialProviderViewController.swift:61-71`; `KloakAutofillService.kt:434-437`), leaking 2FA codes to other apps / Universal Clipboard indefinitely. |
| M10 | Windows | `SettingsView.tsx:165` "Wipe Vault" button calls `window.kloak.wipeVault?.()`, which exists nowhere in `preload.ts`/`main.ts` — the optional-chain resolves to `undefined`, no error is thrown, and the UI proceeds to reload claiming success. The vault is never wiped. |
| M11 | Windows | Clipboard auto-clear (`ItemListView.tsx:33-37`, `ItemDetailPanel.tsx:10-13`) hardcodes a 30s timer that unconditionally overwrites the clipboard regardless of current contents, and ignores the user-configurable `clearClipboardSeconds` setting entirely (dead setting, same pattern as M8). |
| M12 | Windows / Raycast | Password-entropy/strength scoring is independently reimplemented **four times** with drifting thresholds and symbol-pool sizes: `windows-app/src/views/GeneratorView.tsx:4-17`, `windows-app/src/components/PasswordStrength.tsx:7-31`, `raycast-extension/src/totp-helper.ts:149-174`, `raycast-extension/src/generate-password.tsx:140-219`. The same password can be labeled a different strength depending on which Kloak surface shows it. |
| M13 | Extension | `background.ts:1083-1085` uses `setInterval(refreshVaultState, 2500)` as its sync loop — `setInterval` does not keep an MV3 service worker alive; Chrome can suspend it after ~30s idle, silently stalling lock-state propagation until the next real event. The `chrome.alarms`-based tick exists elsewhere and is correct, but this interval-based path isn't using it. |
| M14 | Extension | `host_permissions: ["<all_urls>"]` + unconditional `<all_urls>` content script is the broadest possible grant (expected for a password manager, but worth re-confirming scope against the Chrome Web Store's prior "Yellow Argon" rejection before the next submission). |
| M15 | Core | `crypto/totp.ts:152` compares TOTP codes with plain `===` instead of `timingSafeEqual`, inconsistent with the rest of the codebase's crypto hygiene (low severity alone, meaningfully worse once combined with C1's lack of rate limiting). |

---

## Minor Findings & Technical Debt

- **[Core]** No schema validation on "Kloak JSON" import (`parsers/index.ts:144-151`) — trusts `parsed.items` directly as `VaultItem[]`, unlike every other parser.
- **[Core]** `understander.ts` (352 lines of brand-alias/Levenshtein/cross-type-merge heuristics) has no dedicated test file; only indirect coverage via `merger.test.ts`.
- **[Core]** `socket-server.ts:306-310` `vault.saveItem` catches any `updateItem` error and silently falls back to `addItem`, which can mask unrelated bugs as duplicate-item creation.
- **[Core]** Tombstone retention is 30 days (`sync/vault-merge.ts:52-54`) — a peer offline longer than that can resurrect a deleted item on next sync. Standard LWW/tombstone tradeoff, just worth documenting explicitly for users.
- **[macOS]** `lan-identity.json` persists the LAN X25519 private key in a plaintext JSON file (mode `0600`) rather than Keychain — weaker than the Keychain-backed vault key.
- **[macOS]** `ICloudSyncService.swift:1-7` header comment claims "encrypted using Argon2id"; the actual KDF (`CryptoEngine.swift:51`) is PBKDF2-SHA256 at 600k iterations. Doc/code mismatch.
- **[macOS]** 5 `addObserver`/`DistributedNotificationCenter.addObserver` call sites repo-wide, 0 matching `removeObserver`. Not currently a bug (all are inside singleton `init`s), but a latent leak if any service is ever re-instantiated.
- **[macOS]** `VaultStore.swift` is 1,315 lines with every public mutator duplicated client-side/server-side via `isClientMode` branching; `defaultSeedItems` (line 1289) is a dead empty array, suggesting an incomplete refactor.
- **[iOS]** Force-unwrap `baseAddress!` in `LanSyncClient.swift:142` — benign today, latent crash risk.
- **[Android]** Release builds explicitly disable minification/obfuscation for F-Droid reproducibility (`build.gradle.kts:23-24`) — deliberate tradeoff, not an oversight.
- **[Extension]** 127 occurrences of `any`/`as any` despite `"strict": true` in `tsconfig.json` (35 in `background.ts`, 46 in `popup.ts`) — exactly the boundaries where message payloads and vault-item shapes most need validation.
- **[Extension]** No lint/test script in `package.json`; `packages/tests/` doesn't cover this package at all, so there's no automated guard against C4.
- **[Extension]** Page↔content-script `postMessage` channel correctly checks `event.source === window && event.data.source === 'kloak-webapp-session'` (`content.ts:3417-3418`), but any script in the same page can still forge that message to spoof session-status display — a nuisance, not a credential leak.
- **[Website]** `public/privacy.html:1777` states master keys use "Argon2id (64 MB, 4 iterations, 4 threads)" — the same KDF mismatch as the macOS iCloud comment, but here it's in a **public-facing, legally-relevant** privacy policy. Worth verifying and correcting before the next Chrome Web Store submission, since reviewers and researchers do check these claims against reality.
- **[Website]** `vite.config.ts:10` sets `emptyOutDir: false` with hash-named build output, so every rebuild adds new `assets/*-[hash].js/css` files into `docs/` without removing stale ones — unbounded repo growth on GitHub Pages over successive releases.
- **[Windows]** `electron/main.ts:456` comment justifies `sandbox: false` as "needed so preload can use ipcRenderer," which is inaccurate on Electron 31 (sandboxed preloads support `contextBridge`/`ipcRenderer` fine). Not currently a hole given `contextIsolation`/`nodeIntegration` are already set correctly, but worth enabling `sandbox: true` for defense-in-depth or correcting the comment.
- **[Raycast]** `export-vault.tsx:56-58` renders a full plaintext CSV/JSON vault export directly into a visible, copyable form field with no "this is unencrypted" warning, unlike the encrypted-backup path which prompts for a password.

---

## What's Actually Solid

To keep this balanced — not everything is a finding:

- The **envelope-encryption design** (independent random 256-bit `VaultKey`, PBKDF2-SHA256 wrapping key never stored with plaintext) is sound and consistently implemented across TS/Swift/Kotlin.
- The **`kloak-lan-v1` protocol** (X25519 → HKDF-SHA256 → AES-256-GCM with AAD, deterministic tombstone-based merge) is well-designed and — unusually for a cross-platform project — is implemented with genuine byte-level fidelity across macOS, iOS, and Android, with real RFC 7748 test-vector coverage on the Android side.
- **`raycast-extension`'s** clipboard-auto-clear logic (`search-vault.tsx:99-130`) does this correctly — reads the configured timeout, checks current clipboard contents before clearing — and is the reference implementation the Windows app (M11) and mobile apps (M9) should be brought up to.
- **`windows-app`'s** Electron hygiene is good: the main process never holds vault state directly (everything proxies to `@kloak/daemon`), `preload.ts` uses `contextBridge` with an explicit event allow-list, and `contextIsolation`/`nodeIntegration` are set correctly.
- **The website** has no secrets, no `dangerouslySetInnerHTML`/`eval`, and no tracking code in its React source.
- Neither `windows-app` nor `raycast-extension` reimplements vault cryptography — both correctly delegate to `@kloak/core`/`@kloak/daemon` and only duplicate non-sensitive UI-feedback logic (which is where M12's entropy-formula drift comes from).

---

## Remediation Priority Order

1. **Add caller authentication to both local IPC servers** (`socket-server.ts` and `IPCServer.swift`) — a per-install shared secret or token, checked on every request, and stop sending wildcard `Access-Control-Allow-Origin`. This single fix closes C1 and defangs C2, M4, and much of the exposure from M5/M6. Nothing else in this list matters as much.
2. **Add site-binding validation to `vault.autofill`** so it can't inject credentials for a domain that doesn't match the frontmost window/tab, independent of the IPC-auth fix (defense in depth).
3. **Determine whether `browser-extension.pem` is a live signing key.** If yes: rotate it with the Chrome Web Store, purge it from git history, and add both `.pem`/`.crx` to `.gitignore`. If it's a throwaway dev key, remove it anyway and document why it existed.
4. **Fix the stored-XSS path in the extension** — HTML-escape (or switch to `textContent`) every vault-sourced field (`title`, `username`, notes, alias fields) before any `innerHTML` assignment, especially on the auto-save path.
5. **Either implement real FIDO2/CTAP2 for hardware-key unlock, or remove the feature** — the current implementation provides zero security benefit over not having it, while presenting itself as a stronger unlock method.
6. **Bind biometric unlock to OS-enforced key policy** on both iOS (`SecAccessControl(.biometryCurrentSet)`) and Android (`setUserAuthenticationRequired(true)` + `BiometricPrompt.CryptoObject`).
7. **Remove or properly implement the Threat Shield alias feature** — stop hardcoding a personal forwarding address and reporting a fake connected account.
8. Replace the hand-rolled Android X25519 with a vetted constant-time implementation (BouncyCastle, Tink, or the platform `XDH` KeyAgreement).
9. Fix or remove the Windows "Wipe Vault" button (false success feedback on a destructive action is a trust problem independent of its security severity).
10. Wire up the dead settings: `autoLockMinutes`/clipboard-clear on mobile, clipboard-clear on Windows — or remove the UI for settings that don't do anything.
11. Centralize password-entropy scoring into `@kloak/core` so all four UI surfaces agree.
12. Replace `execSync` string interpolation with `execFileSync` + argument arrays in `platform.ts`/`native-messaging/host.ts`.
13. Adopt a real public-suffix-list library in place of the hardcoded TLD sets in `merger.ts`/`understander.ts`/`vault-manager.ts`.
14. Reconcile the Argon2id-vs-PBKDF2 documentation mismatch in both `public/privacy.html` and the iCloud sync service comment with whatever KDF is actually shipped, before the next Chrome Web Store submission.

---

## Scope Note

This audit read every source file in `packages/core`, `packages/daemon`, `packages/tests`, `packages/macos-app`, `packages/browser-extension`, `packages/ios-app`, `packages/android-app`, `packages/windows-app`, `packages/raycast-extension`, and `packages/website` — roughly 84,000 lines across 214 files. It did not run the apps, so dynamic/runtime-only issues (e.g. actual exploitability of C1/C2 against a live build) are based on static reading of the dispatch logic, not a live PoC. It also did not review `build-*.sh`, `fastlane/`, or CI workflow files beyond noting their existence.
