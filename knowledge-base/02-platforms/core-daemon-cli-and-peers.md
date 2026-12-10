# Core, Daemon, CLI, Raycast Extension & Windows Port

Beyond the flagship macOS app and browser extension, Kloak shares a TypeScript foundation (`@kloak/core` & `@kloak/daemon`) that powers terminal workflows, Raycast launcher commands, and an Electron Windows desktop application.

---

## 1. `@kloak/core` ([`packages/core/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core))

Shared core library providing domain models, crypto, parsers, session guardrails, and merge math:

- **Vault & Crypto**:
  - [`cipher.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/crypto/cipher.ts): PBKDF2-SHA256 (`600,000` iters) + AES-256-GCM envelope initialization, unlock, hardware key wrapping (`hardware-key.ts`), password change, and key zeroization.
  - [`vault-manager.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/storage/vault-manager.ts): Disk read/write, inactivity auto-lock timer, search, CRUD, and `mergeVaultStates` coordination.
  - [`generator.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/crypto/generator.ts) & [`totp.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/crypto/totp.ts): Bias-free random passwords/passphrases/PINs and RFC 6238 TOTP tokens.
  - [`oauth.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/crypto/oauth.ts): OAuth 2.0 / PKCE endpoint definitions and refresh-token rotation handling.
- **Universal Import & Export Engine ([`parsers/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/parsers/index.ts))**:
  - Auto-detects and imports: **1Password** (`.1pux` zip extraction & `.1pif`), **Bitwarden** (`JSON` / `CSV`), **Apple Passwords** (`CSV` + direct macOS Keychain via `KeychainManager`), **Google / Chrome / Edge / Brave / Opera / Firefox** (`CSV`), **LastPass** (`CSV`), **KeePass** (`XML` / `CSV`), **Proton Pass** (`CSV`), **Dashlane** (`CSV`), **Generic CSV** (auto delimiter detection `,`/`;`/`\t`), and **Plain Text / Markdown Notes** (`.txt`, `.md`, `.note`).
  - [`understander.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/parsers/understander.ts): Semantic classification (`isRecoveryCodeItem`, service extraction) used by smart credential combination.
  - [`merger.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/parsers/merger.ts): Pre-import and intra-vault deduplication + `calculateItemRisk` vulnerability scoring.
  - [`export.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/parsers/export.ts): Encrypted backup and interoperable open export formats.
- **Sync & Sessions**:
  - [`lan-sync-protocol.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/sync/lan-sync-protocol.ts), [`vault-merge.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/sync/vault-merge.ts), and [`session-monitor.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/session/session-monitor.ts).

---

## 2. `@kloak/daemon` & Interactive CLI ([`packages/daemon/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/daemon))

Cross-platform Node.js background service and command-line interface:

- **[`socket-server.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/daemon/src/ipc/socket-server.ts)**: Serves JSON-RPC over `~/.kloak/kloak.sock` / `\\.\pipe\kloak` and `127.0.0.1:53152`, integrating `LanSyncServer` on port `53154`.
- **[`native-messaging/host.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/daemon/src/native-messaging/host.ts)**: Implements Chrome's 32-bit length-prefixed stdin/stdout Native Messaging bridge with automatic daemon wake-up fallback.
- **[`cli/index.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/daemon/src/cli/index.ts)**: Terminal CLI (`npm run cli`) for vault init, unlock, search, credential retrieval, password generation, and import/export.

---

## 3. Raycast Extension ([`packages/raycast-extension/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/raycast-extension/package.json))

Published-ready Raycast extension (`author: naetik_arvind`, `license: MIT`) providing **6 instant commands** backed by [`kloak-ipc.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/raycast-extension/src/kloak-ipc.ts):

1. `search-vault`: Instant category-filtered vault search (`Login`, `Secure Note`, `Card`, `Identity`, `Email Alias`, `Authenticator`), 2-column detail inspector toggled with Enter (`4630f1f`), subdomain-aware high-res favicons (`logo-helper.ts`), live 2FA codes (`totp-helper.ts`), copy/paste actions, and `cmd+shift+p` secret reveal (`31a46b0`).
2. `generate-password`: Multi-mode Password, EFF Passphrase, and PIN generator matching macOS rules (`e41f660`).
3. `add-entry`: Dynamic form adapting fields to selected item type + folder assignment (`d4014f9`, `76d376a`).
4. `import-vault`: `Form.FilePicker` with automatic CSV/JSON/XML/1PUX detection (`0b7e93e`).
5. `export-vault`: Export encrypted or portable vault backups.
6. `lock-vault`: Zero-view immediate vault lock across IPC (`mode: "no-view"`).

---

## 4. Windows Desktop Application ([`packages/windows-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/windows-app/package.json))

An **Electron 31 + React 18 + Vite** desktop port (`appId: app.kloak.windows`) embedding `@kloak/core` & `@kloak/daemon` via Windows Named Pipes (`\\.\pipe\kloak`) and `127.0.0.1:53152`:

- **Views (`packages/windows-app/src/views/`)**: `SetupView.tsx`, `UnlockView.tsx`, `VaultMainView.tsx`, `ItemListView.tsx`, `ItemDetailPanel.tsx`, `GeneratorView.tsx`, `SettingsView.tsx`.
- **Automated CI Packaging ([`.github/workflows/windows-build.yml`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/.github/workflows/windows-build.yml))**: Runs `npm ci`, builds `@kloak/core` & `@kloak/daemon`, runs `npm test`, builds Vite + TypeScript Electron main process, and packages **NSIS installer (`x64`) + Portable `.exe`** artifacts on `windows-latest`.
