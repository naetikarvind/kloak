# Build, Test & Release Workflows

Reference guide for building every workspace package, executing Kloak's automated test suites, packaging macOS `.app` / `.dmg` binaries, and deploying GitHub Pages from `dev` to `main`.

---

## 1. Automated Test Suites

Run the TypeScript core & daemon integration suite from the repo root ([`package.json`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/package.json)):

```bash
npm test
```

Runs `npm run build --workspace=packages/core && npm run build --workspace=packages/daemon && npm test --workspace=packages/tests`, executing **10 test suites** in [`packages/tests/src/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/tests/src):
- `crypto.test.ts` — PBKDF2-SHA256 + AES-256-GCM envelope lifecycle & key zeroization
- `generator.test.ts` — CSPRNG bias-free passwords, EFF diceware passphrases, and PIN rules
- `totp.test.ts` — RFC 6238 multi-algorithm OTP verification
- `hardware-key.test.ts` — FIDO2 key registration, wrapping, and mode checks
- `vault-manager.test.ts` — Disk persistence, inactivity auto-lock, CRUD, and search
- `parsers.test.ts` — Multi-manager CSV/JSON/XML/1PUX/plaintext import & export parity
- `merger.test.ts` — Duplicate detection, risk calculation, and smart credential merging
- `session.test.ts` — `SessionCoordinator` & `SessionGuardian` multi-tab expiry/refresh rules
- `ipc.test.ts` — JSON-RPC socket, HTTP PNA loopback, and Native Messaging dispatch
- `lan-sync.test.ts` — `kloak-lan-v1` X25519/HKDF/HMAC pairing & deterministic tombstone merges

### Mobile Cryptographic Verification
- **Android**: Run Gradle unit tests inside [`packages/android-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app) (`./gradlew test`, covering `KloakCryptoUnitTest.kt`).
- **iOS**: Run Xcode unit tests via [`KloakMobile.xcodeproj`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/KloakMobile.xcodeproj) covering `KloakMobileTests.swift`.

---

## 2. Desktop & Web Build Matrix

| Target | Command | Output Artifacts |
| :--- | :--- | :--- |
| **macOS `.app` + `KloakHelper`** | [`./build-app.sh`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/build-app.sh) | `dist/Kloak.app` (with embedded `KloakHelper.app`, compiled `Assets.car` + `AppIcon.icns`, clean ad-hoc signing) |
| **macOS `.dmg` Installer** | [`./build-dmg.sh`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/build-dmg.sh) | `dist/Kloak-macOS-v<version>.dmg` with Retina HiDPI Finder layout (`generate-dmg-background.swift`) |
| **Browser Extension (`v1.3`)** | `npm run pack:extension` | `dist/kloak-browser-extension/` & `dist/kloak-browser-extension-v1.3.zip` |
| **Website + Privacy Portal** | `npm run website:build` | Built static site emitted directly into [`docs/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/docs) for GitHub Pages |
| **Raycast Extension** | `npm run publish:raycast` | Linted & published `@raycast/api` bundle |
| **Windows Installer & Portable** | [`.github/workflows/windows-build.yml`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/.github/workflows/windows-build.yml) | CI workflow uploading `packages/windows-app/release/*.exe` (NSIS + Portable) |

---

## 3. Git Branching & Deployment Convention

All development follows the repository's two-branch promotion workflow:
1. Author code, build outputs (`docs/`, extension bundles), and documentation updates on **`dev`**.
2. Run verification (`npm test`, extension/website builds where applicable) and commit cleanly to `dev`.
3. Push `origin dev`, fast-forward `main` (`git checkout main && git merge --ff-only dev`), push `origin main` (publishing updated [`docs/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/docs) via GitHub Pages), and switch working tree back to **`dev`**.
