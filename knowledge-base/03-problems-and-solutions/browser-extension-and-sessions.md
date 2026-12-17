# Problems & Solutions: Browser Extension, IPC & SessionGuardian

Bugs resolved across the Manifest V3 background worker, in-page Shadow DOM overlay, extension popup, bidirectional lock sync, and multi-tab `SessionGuardian`.

---

## 1. Popup Position Oscillation at Narrow Widths (`328cef6`)
- **Problem**: The in-page credential autofill card placed beneath focused website inputs vibrated horizontally/vertically in a rapid feedback loop on certain login layouts.
- **Root Cause**: Dynamically resizing the floating Shadow DOM box width triggered layout recalculations or scrollbar flips near viewport edges, moving `getBoundingClientRect()` coordinates on each focus/scroll check.
- **Solution**: Locked the in-page overlay to a crisp fixed **`285px` compact card** (`328cef6`) with solid focus-target anchor caching and scoped unique Shadow DOM style IDs (`84216fc`) so host page CSS never alters box dimensions.

---

## 2. Password Generator Slider Re-Rendering & Popup Scroll Reset (`492468b`, `a0a59cb`)
- **Problem**:
  - Dragging the length slider or clicking toggle chips in the Extension Password Generator re-rendered the entire popup view, losing slider thumb capture (`492468b`).
  - Periodic TOTP countdown ticks and background vault polls tore down and replaced innerHTML across all tabs, resetting scroll position and clearing active text selections (`a0a59cb`).
- **Solution**:
  - Rewrote popup UI updates in [`popup.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/popup.ts) to diff and patch list rows, TOTP ring SVGs, and session countdown text **in place** while leaving active inputs and generator sliders untouched.

---

## 3. Card Spotlight Hover Sheen Getting Stuck (`ce1125f`)
- **Problem** *(reported via Screen Recording `2026-12-01 at 8.26.02 PM.mov`)*: Moving the cursor rapidly out of an item card left its glowing spotlight gradient frozen until hovering another card.
- **Root Cause**: The spotlight listener was attached only to `mousemove` inside `#detail-pane`; moving sideways onto the navigation rail or outside the compact browser popup window skipped card `mouseleave` events.
- **Solution**: Tracked `activeSpotlightCard` globally in [`popup.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/popup.ts), calling `clearSpotlight()` on `document` `pointermove`, `mousemove`, `pointerout`/`mouseout` (when `!evt.relatedTarget`), `pointerleave`, window `blur`, and `#detail-pane` `scroll`.

---

## 4. Disconnected Lock State & Chrome `PNA` Loopback Blocking (`a2e3513`, `64cbfae`)
- **Problem**:
  - Locking or unlocking the macOS app did not update an already-open Chrome extension popup/sidepanel until closed and reopened — worse on Chrome Web Store builds due to missing Private Network Access (`PNA`) headers (`ERR_FAILED` on `127.0.0.1:53152`) and stale Node daemons shadowing `KloakHelper`.
- **Solution (`64cbfae`)**:
  - Added `Access-Control-Allow-Private-Network: true` to HTTP OPTIONS preflights and responses on port `53152`.
  - Evicted orphaned Node daemons on `KloakHelper` startup and installed Native Messaging manifests across all major browsers + Store extension IDs.
  - Added background status polling + immediate in-memory `cachedItems` wipe + real-time **`VAULT_STATE_CHANGED`** broadcasts to Popup and Side Panel views whenever lock state transitions.

---

## 5. Multi-Tab Same-Website Session Banner Leak & Phantom Alerts (`90ed867`, `60dc0c9`, `91a7a4d`, `e2eb55f`)
- **Problem** *(four compounding session bugs resolved cleanly across commits)*:
  1. **Phantom & Closed-Tab Ghosts (`90ed867`)**: Background timers continued firing session-expired warnings for tabs the user had already closed.
  2. **Sign-In Loop Suppression (`60dc0c9`)**: Navigating to a login screen (`login_redirect`) showed an annoying "Session Expired" banner right on top of the active login form.
  3. **Logout / `bfcache` Artifacts (`91a7a4d`)**: Logging out or using browser Back (`bfcache`) left old session expiry timers alive or showed cryptic HTTP `401s` warnings.
  4. **Same-Origin Multi-Tab Collision (`e2eb55f`)**: Having the same website (e.g., two Gmail/Google tabs) open simultaneously caused one tab's `sessionStorage` hook or expired cookie timestamp to mirror onto every sibling tab and re-broadcast redundant banners — plus clicking `Open` reloaded the page instead of focusing the live tab.
- **Solution ([`session-guardian.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/session-guardian.ts), [`background.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/background.ts))**:
  - Annotated signals with `signalScope: 'tab' | 'store'` and bound `ExtensionTrackedSession` to explicit `tabId` + `cookieStoreId`.
  - Deduplicated browser notifications by `(cookieStoreId, domain, severity)` and synchronized shared dismissal keys across sibling tabs.
  - Stopped carrying forward expired `existing.expiresAt` values onto fresh active logins, persisted dismiss/alert state across MV3 worker restarts, pruned closed/logged-out/bfcache sessions cleanly, suppressed alerts on login pages, and made Popup `Open` activate the existing tab without reloading.

---

## 6. False Session Timeouts & In-Page Alerts on Healthy Websites (`Dec 17, 2026`)
- **Problem**: Kloak popped up "Session Expiring Soon" / "Session Expired" banners on active, healthy websites because it could not accurately identify the governing timeout.
- **Root Causes**:
  1. `inspectTabCookiesAndSession()` previously took `Math.min(...)` across all matching cookies, causing short-lived auxiliary/handshake cookies (`oauth_state`, `auth_nonce`, `logged_in=false`) or rotating 5-minute `access_token` cookies to override 30-day session/refresh cookies or session-scoped cookies (`PHPSESSID` with `expirationDate === undefined`).
  2. `content.ts` inspected `localStorage` JWTs once at load (`+600ms`), firing `status: 'expired'` for unused leftover keys even on valid cookie-authenticated sites, and never checked sibling `refresh_token` entries or revalidated tokens before alerting.
  3. Default `hardMaxLifetimeMinutes = 480` forced `PROMPT_EXPIRED` after 8 hours even on long-lived cookie sessions with no explicit vault policy cap.
  4. `evaluateAllTrackedSessions()` fired popups from cached `expiresAt` without re-checking live sliding cookies or refreshed storage tokens first.
- **Solution ([`session-guardian.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/session-guardian.ts), [`background.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/background.ts), [`content.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/content.ts), [`SessionMonitorService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/SessionMonitorService.swift))**:
  - Replaced `Math.min` with 3-tier `resolveCookieSessionTimeout()` (server session/refresh cookies > auth markers > standalone tokens) plus negative filtering for CSRF/state/nonce/clearance/logged-out cookies and proper support for browser-session cookies (`clearExpiry`).
  - Added live pre-alert cookie & storage revalidation (`revalidateSessionBeforeAlert` + `REVALIDATE_SESSION_TOKENS` + `storage` listener) and verified live cookies before honoring JWT claims.
  - Scoped `hardMaxLifetimeMinutes` strictly to explicit per-item policies or vault-managed OAuth refresh flows (`oauth_token` / `auto_oauth_refresh`).
