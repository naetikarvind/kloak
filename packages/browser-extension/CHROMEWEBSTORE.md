# Chrome Web Store Listing — Kloak Password Manager

## Store Metadata

- **Name**: Kloak Password Manager
- **Version**: 1.3
- **Extension ID**: `hajgkgmajepndkhjhcgjenjnfojlphod`
- **Category**: Productivity / Privacy & Security
- **Short Description** (117 / 132 chars max):
  Local-first password manager with instant autofill, built-in 2FA authenticator, session watch, and phishing defense.
- **Single Purpose Statement (Concise — Recommended for Dashboard input field)**:
  Securely autofill and manage login credentials, two-factor authentication codes, and active web sessions from the local Kloak vault.

- **Single Purpose Description (Detailed / Reviewer Explanation)**:
  The single purpose of Kloak Password Manager is to securely autofill login credentials, passkeys, and two-factor authentication (TOTP) codes from the user's local, encrypted vault directly into website login fields while protecting active signed-in sessions. All features—including 1-click Shadow-DOM autofill, per-tab Session Expiration Watch, secure password generation for registration forms, and anti-phishing domain verification—exist solely to facilitate and protect this credential filling and session security flow.

---

## Detailed Description (Store-Facing Plain Text)

Kloak is a fast, local-first password manager, 2FA authenticator, and session guard built for speed, zero-knowledge privacy, and seamless autofill. Powered by your local encrypted vault and native macOS KloakHelper daemon, Kloak keeps your passwords, passkeys, TOTP seeds, and active session monitors strictly on your own device—never on third-party cloud servers.

Enjoy instant inline credential autofill on any website, live 2FA countdown rings, Touch ID biometric unlock, anti-phishing domain verification, per-tab Session Expiration Watch, and high-entropy password generation directly inside your browser.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
KEY FEATURES & CAPABILITIES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• 100% LOCAL-FIRST & ZERO-KNOWLEDGE SECURITY
Your master password, credentials, and encryption keys never leave your machine. Your vault is encrypted locally using authenticated AES-256-GCM and hardened with Argon2id key derivation. Zero cloud accounts, zero third-party server exposure, and zero telemetry.

• INTELLIGENT SHADOW-DOM IN-PAGE AUTOFILL
Detects login, registration, and 2FA fields in an isolated Shadow DOM container without letting host page scripts read your vault. Fill usernames and passwords together with Fill All, copy individual fields cleanly, or review exact hostname risk before submitting.

• PER-TAB SESSION EXPIRATION WATCH & GUARDRAILS
Prevent losing unsaved drafts and active sessions across your web dashboards and cloud consoles. Kloak tracks authenticated session expiry metadata strictly per tab and cookie store—alerting you cleanly before timeout with 1-click Renew or interactive Sign In while pruning closed tabs immediately.

• INTEGRATED 2FA TOTP AUTHENTICATOR
Generates standard RFC 6238 two-factor authentication codes with live 30-second countdown rings inside the inline overlay, toolbar popup, and docked Chrome Side Panel—letting you copy or fill 6-digit codes with one click.

• TOUCH ID & FIDO2 HARDWARE SECURITY KEYS
Unlock your vault directly from the browser extension popup or inline overlay using Touch ID via your macOS helper, or authorize access with a physical FIDO2 security key when enrolled.

• REAL-TIME PHISHING & HOMOGRAPH DEFENSE
Verifies exact origin hostnames, certificate context, and lookalike patterns before surfacing credentials, displaying clear risk indicators right inside the autofill card.

• DOCKED CHROME SIDE PANEL & CONTEXTUAL POPUP
Keep your full credential vault and live session status open alongside complex workflows via Chrome's native Side Panel, or open the lightweight popup for instant domain matches, quick 2FA copies, and password generation.

• HIGH-ENTROPY PASSWORD, PASSPHRASE & ALIAS TOOLS
Generate WebCrypto CSPRNG random passwords, EFF multi-word passphrases, or masked email aliases directly during account sign-up and save them cleanly into your local vault.

• UNIVERSAL 1-CLICK MIGRATION & ENCRYPTED NOTES
Migrate existing logins, two-factor secrets, and encrypted notes effortlessly from standard CSV, JSON, XML, or plain text export files directly into your local vault.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
WHAT'S NEW IN VERSION 1.3 (RELEASE NOTES)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• NEW: PER-TAB SESSION EXPIRATION WATCH & COOKIE-STORE ISOLATION
Monitor live authenticated sessions across signed-in web apps right inside the new Sessions toolbar view, docked Side Panel, and native desktop notifications. Multi-tab sessions on the same origin remain isolated per tab and browser cookie store so duplicate tabs never trigger false cross-tab banners or carry stale expiry timestamps onto fresh logins.

• IMPROVED: NON-RELOADING TAB SWITCHING & ALERT DEDUPLICATION
Clicking Open on any monitored session switches smoothly to the exact active tab without reloading or losing unsaved drafts. Dismissed session alerts stay synced across duplicate tabs and clear immediately when tabs close.

• REFINED: SHADOW-DOM IN-PAGE AUTOFILL OVERLAY
Updated inline autofill panel with direct Fill All, separate USER / PASS quick controls, live circular 2FA countdown badge with one-click Copy, instant New Pass & Mask Alias shortcuts, and 0% Risk domain verification status.

• POLISHED: HOVER SPOTLIGHT & DOCKED SIDE PANEL STATE SYNC
Extension popup card highlights now clear automatically when your cursor exits the card or popup loses focus, while Side Panel settings, favorites, and session statuses update cleanly in-place without full-screen resets.

• ENHANCED: REAL-TIME BI-DIRECTIONAL LOCK & PNA HARDENING
Locking your vault from the browser immediately wipes in-memory plaintext secrets and locks the companion macOS app (and vice versa), backed by local IPC hardening and full permission disclosures.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
HOW TO USE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Install the Kloak Password Manager browser extension (v1.3).
2. Open the Kloak macOS app (or standalone daemon) and unlock with your master password or Touch ID.
3. Visit any website—click the Kloak shield icon inside username/password fields for inline autofill, live 2FA codes, and 0% risk checks.
4. Open the Sessions tab in the toolbar popup or Chrome Side Panel to monitor expiring logins before unsaved work is lost.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PRIVACY & DATA SAFETY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Zero Remote Tracking: Kloak does not collect, transmit, store, or sell personal data, analytics, or browsing history.
• No Third-Party Cloud Servers: Credentials, TOTP secrets, and keys stay 100% encrypted locally on your device.
• Strict Cookie & Session Hygiene: Session Watch reads only cookie expiration metadata in volatile RAM per active tab—secret session values never leave your browser.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PERMISSIONS TRANSPARENCY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Here is why Kloak v1.3 declares each Manifest V3 permission:

• "Read and change data on all websites" (<all_urls>): Enables the Shadow-DOM autofill content script to detect login, registration, and 2FA fields and insert requested credentials cleanly.
• "Read browsing history" (tabs): Identifies active tab hostnames and tab IDs for matching logins, phishing checks, and switching directly to expiring tabs when clicking Open.
• "Access current tab" (activeTab): Grants temporary page access only when you explicitly click the toolbar popup or trigger autofill.
• "Read and modify cookies" (cookies): Inspects cookie expiration timestamps scoped by cookie store strictly in local RAM for Session Expiration Watch warnings. Cookie values are never stored, logged, or transmitted.
• "Schedule background checks" (alarms): Powers periodic local session-expiration checks and idle auto-lock timers without keeping unnecessary background pages awake.
• "Display notifications" (notifications): Sends local OS/browser notifications when an active login session is about to expire so you do not lose unsaved form drafts.
• "Manage side panel" (sidePanel): Renders the docked Side Panel view alongside active tabs.
• "Communicate with cooperating native applications" (nativeMessaging): Bridges over local OS IPC to the companion Kloak macOS daemon.
• "Modify clipboard" (clipboardWrite): Enables one-click copying for passwords, aliases, and 2FA codes.
• "Storage" (storage): Saves local UI preferences, lock timeouts, and session-alert settings inside local browser storage.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SUPPORT & PRIVACY POLICY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Live Privacy Policy (Web Store URL): https://naetikarvind.github.io/kloak/privacy.html
• Official Website: https://naetikarvind.github.io/kloak/
• Open Source Repository: https://github.com/naetikarvind/kloak
• Manual Package (.zip): https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.3.zip

---

## Permissions Justification (For Google Review Team — Complete v1.3 Audit)

| Permission | Review Justification |
|---|---|
| `<all_urls>` | Required so `dist/content.js` can detect login, registration, and 2FA input fields across arbitrary websites visited by the user and render the isolated Shadow-DOM autofill overlay upon user interaction. |
| `tabs` | Required to read the active tab's hostname to query matching local vault logins, defend against phishing/lookalike domains, isolate Session Watch state by tab, and focus an expiring tab when the user clicks "Open". |
| `activeTab` | Grants temporary execution access when the user explicitly interacts with the popup, Side Panel, or inline autofill control on the current tab. |
| `cookies` | Used strictly in volatile RAM by Session Expiration Watch to read cookie expiration metadata (`expirationDate`) per `cookieStoreId` so Kloak can warn the user before an authenticated session times out and causes unsaved form loss. Raw cookie secrets are never logged or transmitted anywhere. |
| `alarms` | Used by the Manifest V3 service worker to schedule lightweight periodic session-expiration checks and local auto-lock idle enforcement. |
| `notifications` | Used solely to display local desktop notifications warning the user before an authenticated work session expires (deduplicated per cookie store and domain). |
| `sidePanel` | Enables Chrome's native docked Side Panel so users can browse credentials, copy TOTP codes, and inspect active tab sessions alongside web applications. |
| `nativeMessaging` | Exchanges encrypted IPC messages with the local Kloak native helper (`com.kloak.daemon`) on macOS so vault secrets stay stored strictly on-device. |
| `clipboardWrite` | Enables one-click copying of generated passwords, usernames, aliases, and 2FA codes upon explicit user clicks. |
| `storage` | Persists local preferences, idle lock timers, and Session Watch dismissals locally in `chrome.storage.local` with zero external cloud sync. |

---

## Promotional & Store Graphic Assets (v1.3)

All required visual assets are pre-rendered in `packages/browser-extension/promo/`:

- **Screenshots (5 × `1280×800` Opaque 24-bit RGB PNG, `hasAlpha: no`)**:
  1. `promo/screenshots/screenshot-1-autofill.png` — Shadow-DOM In-Page Autofill Overlay (`Fill All`, Live 2FA Ring, `New Pass`, `Mask Alias`, `0% Risk · Verified`)
  2. `promo/screenshots/screenshot-2-vault.png` — Context-Aware Toolbar Vault Popup
  3. `promo/screenshots/screenshot-3-sessions.png` — Per-Tab Session Expiration Watch (`ALERTS`, `Renew`, `Sign In`, OAuth/IAM Expiry Monitoring)
  4. `promo/screenshots/screenshot-4-generator.png` — Cryptographic Password & Alias Generator Popup
  5. `promo/screenshots/screenshot-5-sidepanel.png` — Docked Chrome Side Panel & Live Session State
- **Small Promo Tile**: `promo/small-promo-440x280.png` (`440×280`)
- **Marquee Promo Tile**: `promo/marquee-promo-1400x560.png` (`1400×560`)

---

## Version 1.3 Submission — Notes for Reviewer

When submitting **Version 1.3** (`dist/kloak-browser-extension-v1.3.zip`) in the **Chrome Web Store Developer Console**, paste the following into **Notes for the reviewer**:

```text
Dear Chrome Web Store Review Team,

Thank you for reviewing Kloak Password Manager (Version 1.3).

Below is our testing guide, permission justifications covering every permission in manifest.json (including cookies, alarms, notifications), release highlights, and privacy compliance confirmation.

============================================================
1. TESTING GUIDE (NO ACCOUNT OR SIGNUP REQUIRED)
============================================================
Kloak is 100% local-first and zero-knowledge. No cloud account, registration, email, or payment is required.

A. Initial Setup & Vault Unlock:
1. Click the Kloak icon in the Chrome toolbar.
2. Create a local test Master Password when prompted (e.g., "KloakTest2026!").
3. The vault unlocks in-memory showing suggested items, vault categories, Generator, and Sessions tabs.

B. Testing Credential Creation & Shadow-DOM In-Page Autofill:
1. Click "+" to add a test login (Title: Example Test, Website: example.com, Username: testuser@example.com, Password: generate via Key icon, Save).
2. Open https://example.com or any standard sign-in form.
3. Click the Kloak shield badge inside the login input field to open the inline Shadow-DOM overlay, and click "Fill All" or individual USER / PASS fill actions.

C. Testing Session Expiration Watch (New in v1.3):
1. Click the "Sessions" icon in the left navigation rail of the popup (or open the Chrome Side Panel).
2. View active tab/session tracking status, policy mode indicators, and draft-preservation guardrails. Session expiry timestamps are inspected strictly locally in RAM.

D. Testing Bi-Directional Lock & Memory Zeroization:
1. Click the Lock button in the popup or Side Panel navigation rail.
2. All decrypted secrets are wiped immediately from volatile extension memory and the UI returns cleanly to the locked screen.

============================================================
2. OPTIONAL DESKTOP COMPANION APP INTEGRATION
============================================================
Kloak integrates seamlessly with the optional Kloak macOS app/daemon:
- Release URL: https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg
- Local IPC: Strictly standard Chrome nativeMessaging and localhost loopback (127.0.0.1:24127) with Private Network Access (PNA) preflight headers.
- Zero Cloud: Zero remote servers, zero analytics, zero external credential transmission.

============================================================
3. COMPLETE MANIFEST PERMISSION JUSTIFICATIONS
============================================================
Every permission declared in manifest.json v1.3 strictly supports credential security and active session protection:
- "<all_urls>": Detects login/2FA inputs in dist/content.js and renders the isolated Shadow-DOM autofill overlay upon user interaction.
- "tabs" & "activeTab": Reads the active tab origin hostname to match credentials locally, block phishing lookalikes, isolate session monitoring per tab, and focus existing tabs via "Open".
- "cookies": Inspects cookie expiration timestamps (`expirationDate`) per `cookieStoreId` strictly in local volatile RAM to warn users before an authenticated web session drops. Cookie values are never exported or transmitted remotely.
- "alarms": Schedules lightweight periodic Session Watch countdown checks and auto-lock idle timers.
- "notifications": Displays local desktop warnings when a tracked session is expiring (deduplicated per tab/cookie store).
- "sidePanel": Provides Chrome's native docked Side Panel alongside web pages.
- "nativeMessaging": Communicates with the local Kloak desktop daemon over local OS pipes.
- "clipboardWrite": Supports one-click copy of passwords, aliases, and 2FA codes.
- "storage": Stores UI preferences and lock settings locally in chrome.storage.local.

============================================================
4. WHAT'S NEW IN VERSION 1.3
============================================================
- Added Per-Tab Session Expiration Watch (`cookies`, `alarms`, `notifications`) with cookieStoreId isolation so duplicate tabs never cross-contaminate session banners.
- Added non-reloading tab switching on "Open" and closed-tab session pruning.
- Refined Shadow-DOM In-Page Autofill overlay (Fill All, live 2FA ring + COPY, New Pass, Mask Alias, 0% Risk domain verification).
- Fixed cursor spotlight highlight cleanup in popup cards on exit/blur and streamlined Side Panel live updates.
- Updated Privacy Policy (https://naetikarvind.github.io/kloak/privacy.html) to v1.3 with complete technical disclosures for every manifest permission.

============================================================
5. PRIVACY & COMPLIANCE CONFIRMATION
============================================================
- Live Privacy Policy: https://naetikarvind.github.io/kloak/privacy.html
- Zero third-party analytics, tracking, advertising, or remote code execution.
- All JavaScript dependencies are bundled statically in dist/ via esbuild.

Contact:
Privacy / Developer Contact: privacy@kloak.app
Repository: https://github.com/naetikarvind/kloak
```

---

## Privacy Practices Tab Checklist (Developer Console)

Before clicking **Submit for review**:
1. **Privacy Policy URL**: `https://naetikarvind.github.io/kloak/privacy.html`
2. **Upload `dist/kloak-browser-extension-v1.3.zip`** under **Package** (`version: 1.3`).
3. **Upload Updated Screenshots** (`1280×800`) from `packages/browser-extension/promo/screenshots/screenshot-1..5`.
4. **Data Usage Disclosures**: Confirm *Authentication information*, *Website content*, and *Web history (ephemeral active-tab URLs & local cookie TTL metadata)* — zero remote storage or sharing.
5. **Certifications**:
   - [x] I do not sell or transfer user data to third parties
   - [x] I do not use or transfer user data for purposes unrelated to my item's single purpose
   - [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

---

## Yellow Argon Appeal Note (Version 1.3)

```text
Dear Chrome Web Store Review Team,

Regarding Kloak Password Manager (ID: hajgkgmajepndkhjhcgjenjnfojlphod, v1.3) and Violation Reference ID: Yellow Argon:

The flagged text listed supported third-party import formats in our local migration feature. There was zero intent to manipulate search placement or keyword stuff.

We have updated the Store Listing description to remove all third-party brand names, browser names, and file extension lists, replacing them with a concise plain-language summary of local CSV/JSON/XML import support. Our permissions and Privacy Policy (https://naetikarvind.github.io/kloak/privacy.html) are also fully updated and saved.

We kindly request a re-review of our updated v1.3 listing. Thank you.

Kloak Development Team (privacy@kloak.app)
```
