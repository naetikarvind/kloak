# Browser Extension (`MV3 v1.3`)

The Kloak browser extension ([`packages/browser-extension/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension)) supports **Chrome, Brave, Arc, Microsoft Edge, Opera, and Mozilla Firefox** via Manifest V3 (`version: "1.3"`). It pairs a closed Shadow DOM in-page autofill overlay with a 4-pane browser Popup, a full-height Docked Side Panel, `SessionGuardian` monitoring, and real-time AI phishing defense.

---

## 1. Architecture & Permissions ([`manifest.json`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/manifest.json))

- **Background Service Worker ([`background.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/background.ts))**:
  - Primary communication uses HTTP JSON-RPC (`http://127.0.0.1:53152`) with Chrome PNA headers; seamlessly falls back to `chrome.runtime.connectNative('app.kloak.native')` if the desktop helper needs wake-up.
  - Maintains `sessionRegistry`, `sessionAlerts`, `deliveredBrowserNotificationIds`, `dismissedSharedAlertKeys`, `sessionRefreshLocks`, and `recentlyClosedTabIds`.
- **MV3 Permissions**:
  - `storage`, `tabs`, `activeTab`, `nativeMessaging`, `sidePanel`, `clipboardWrite`, `alarms`, `notifications`, `cookies`, host `<all_urls>` (necessary for universal login form detection, session cookie expiration reading, and certificate/domain checks).

---

## 2. In-Page Closed Shadow DOM Overlay ([`content.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/content.ts))

To prevent malicious or CSS-heavy host web pages from reading credentials inside the UI or breaking Kloak's Liquid Glass styling:

1. **Isolated Host & Scoped Styles**: Injects a closed `ShadowRoot` container (`84216fc` scoped styles) anchored below focused username, email, password, or 2FA fields.
2. **Japanese Bento Adaptive Layout**:
   - **Matched Vault Credentials**: Displays matching site accounts with favicons (`favicon-service.ts`), risk badges (`risk-assessment.ts`), `Fill` (fills username + password + live 2FA code cleanly via React/Vue/Angular-compatible input events), and recovery code checklists inside an interactive Bento tracker (`103d75f`).
   - **Contextual Password Generator**: Interactive length slider and rule toggles (plus Decrypted reveal) ready on signup/change-password forms.
   - **Disposable Email Alias Masker (`threat-detector.ts`)**: Generates custom forwarded aliases on demand when signing up on untrusted or tracking-heavy sites.
   - **Inline Threat Inspector Drawer (`ai-threat-engine.ts`)**: Expandable drawer displaying SSL/TLS validation level (EV/OV/DV), RDAP domain age/owner verdict, and risk warnings before autofilling.

---

## 3. 4-Pane Popup & Docked Side Panel ([`popup.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/popup.ts), [`sidepanel.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/sidepanel.ts))

Both Popup and Side Panel share real-time vault state (`VAULT_STATE_CHANGED`) and seamless Touch ID / Master Password unlock (`a672552`, `d20d2e8`):

- **4 Core Navigation Panes (`c263b35`)**:
  1. **Vault / Suggested**: Suggested credentials for the active tab (registrable eTLD+1 matching) + full instant search, folder/category filtering, live TOTP code copy with ring progress, and stacked-detail navigation (`b9f0b69`).
  2. **Security Shield**: Live TLS + Domain Intel + Damerau-Levenshtein typosquatting verdict for the current website.
  3. **Session Watch**: Real-time countdown badges for expiring authenticated web sessions, with one-click `Open` (focuses existing tab without reloading!) or `Dismiss`.
  4. **Password Generator**: Full Password / EFF Passphrase / PIN generator with copy-to-clipboard and slider state preserved across background updates (`a0a59cb`).
- **In-Place DOM Diffing (`a0a59cb`)**: Updates vault rows, TOTP timers, and session counters in place without tearing down scroll positions, active search queries, or spotlight hover state.

---

## 4. `SessionGuardian` (`session-guardian.ts`)

Monitors web session health across open tabs without ever storing plaintext cookies or silently replaying passwords ([`session-guardian.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/session-guardian.ts#L1-L90)):

- **Signal Sources (`SessionSignalSource`)**: `cookie_expiry`, `jwt_claim`, `webapp_hook`, `http_401`, `login_redirect`, `item_timer`, `oauth_token`.
- **Tab & Storage Scope Isolation (`e2eb55f`)**:
  - Every `ExtensionTrackedSession` records `tabId`, `cookieStoreId`, and `signalScope: 'tab' | 'store'`.
  - SessionStorage / page hooks stay isolated to their specific `tabId`, while shared `cookieStoreId` (same container profile) notifications are deduplicated per `(cookieStoreId, domain, severity)` so opening 2+ tabs to the same site never leaks stale or duplicate expiry banners across tabs.
- **Draft Preservation**: Alerts before expiry (`DEFAULT_SESSION_MONITOR_SETTINGS.warnMinutes = 5`, `hardMaxLifetimeMinutes = 480`) so users can refresh or re-auth before losing unsaved work.

---

## 5. AI Threat Shield ([`ai-threat-engine.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/ai-threat-engine.ts), [`threat-detector.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/threat-detector.ts))

Synthesizes four concurrent checks into an `AIThreatEvaluation` (`VERIFIED_SAFE`, `LOW_RISK`, `CAUTION_SUSPICIOUS`, `CRITICAL_PHISHING_THREAT`):
1. **Damerau-Levenshtein + QWERTY Adjacency Typosquatting**: Detects 1-character transpositions, homoglyphs, and adjacent-key lookalikes against `KNOWN_BRANDS` & `HIGH_PROFILE_DOMAINS` (`686f565`), while whitelisting official subdomains (`e62fcda`, e.g., `gemini.google.com`).
2. **Certificate Analysis (`certificate-analyzer.ts`)**: Checks EV/OV/Tier-1 CA trust vs self-signed or expired certs.
3. **Domain Ownership & Age (`domain-intel.ts`)**: Queries RDAP/DoH metadata for newly registered or suspiciously obscured domains.
4. **URL Heuristics**: Evaluates risky TLDs, deceptive subdomain stacking, and punycode/IDN tricks.
