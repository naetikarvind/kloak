# Chrome Web Store `v1.3` Packaging, Privacy Practices & Appeal Reference

Operational runbook for packaging, validating, and submitting Kloak Browser Extension **`v1.3`** ([`manifest.json`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/manifest.json)) to the Chrome Web Store, Chrome-based stores (Brave, Edge, Opera, Arc), and AMO.

---

## 1. Automated Production Packaging ([`pack-extension.mjs`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/scripts/pack-extension.mjs))

Run from the repository root:

```bash
npm run pack:extension
```

The script automatically:
1. Reads `version` from `packages/browser-extension/manifest.json`.
2. Compiles MV3 bundles via `esbuild` (`npm run build --workspace=@kloak/browser-extension`).
3. Copies runtime assets (`manifest.json`, `dist/`, `icons/`, `popup/`, `sidepanel/`) into `dist/kloak-browser-extension/`.
4. Strips any local development `"key"` property from the staged `manifest.json` (`7dd62b7`).
5. Cleans macOS `.DS_Store` metadata files.
6. Emits `dist/kloak-browser-extension-v<version>.zip` and `dist/kloak-browser-extension.zip`.

---

## 2. Dashboard Permission Justifications (`Privacy Practices`)

Every requested MV3 permission documented verbatim in [`CHROMEWEBSTORE.md`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/CHROMEWEBSTORE.md) and [`privacy.html`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/public/privacy.html):

| Permission | Approved Local-Only Justification |
| :--- | :--- |
| **`alarms`** | Runs lightweight periodic background schedules in the MV3 service worker to check session token/cookie expiration windows (warning users before losing unsaved work on expiring portals) and synchronize lock/unlock status with the local desktop app over loopback IPC (`127.0.0.1:53152`). |
| **`cookies`** | Reads session cookie expiration timestamps (`expirationDate`) locally for sites with open browser tabs solely to alert the user before an authenticated session expires or clear stale session indicators upon logout; cookies are never extracted, stored on disk by the extension, or transmitted off the device. |
| **`notifications`** | Displays optional, user-controlled local desktop notifications when an active web session is about to expire or has been revoked (with per-tab deduplication) and never emits marketing or promotional alerts. |
| **`nativeMessaging`** | Communicates with the local Kloak desktop daemon (`app.kloak.native`) via 32-bit length-prefixed stdin/stdout JSON if loopback HTTP needs wake-up. |
| **`storage`**, **`tabs`**, **`activeTab`** | Matches active domain URLs locally via eTLD+1 comparison (`getRegistrableDomain`), scopes multi-tab session banners, and persists non-sensitive UI preferences & alert dismissals. |
| **`sidePanel`**, **`clipboardWrite`** | Renders the docked browser Side Panel and handles user-triggered 1-click username/password/2FA code copies. |
| **`<all_urls>`** | Enables universal credential detection, Shadow DOM autofill overlays, local session expiration monitoring, and phishing/certificate analysis across websites. |

---

## 3. Store Assets & Metadata Checklist

- **Store Copy Source**: [`packages/browser-extension/CHROMEWEBSTORE.md`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/CHROMEWEBSTORE.md)
- **Privacy Policy URL**: `https://naetikarvind.github.io/kloak/privacy.html`
- **Promo & Screenshots**: Rendered non-alpha PNG screenshots (`1280x800`) + `small-promo-440x280.png` inside `packages/website/public/screenshots/` and generated via `scripts/render-store-screenshots.swift` / `scripts/render-small-promo.swift`.
- **Yellow Argon Policy Guardrail**: Never enumerate third-party brand names (`1Password`, `Bitwarden`, `LastPass`, `KeePass`, etc.) or comma-separated file extension keyword lists in the Store Description — describe supported import formats naturally as `standard CSV, JSON, XML, or plain text export files`.
- **Appeal Readiness (`< 1000` chars)**: [`CHROMEWEBSTORE.md`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/CHROMEWEBSTORE.md) preserves the concise compliant **Yellow Argon Appeal Note** documenting the removed string and re-submission verification.
