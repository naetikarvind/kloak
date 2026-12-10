# Problems & Solutions: Security, Parsers, Health & `JEV AI` Favicons

Postmortems across phishing heuristics, physical hardware key verification, vault merging, search indexing, and contrast-adaptive icon rendering.

---

## 1. Phishing False Positives on `gemini.google.com` & `opera.com` (`e62fcda`, `686f565`)
- **Problem**: Users visiting legitimate major portals like `gemini.google.com` or `opera.com` received false-positive "Typosquatting / Phishing Warning" alerts from Kloak's Threat Shield.
- **Root Cause**:
  - Naive string distance comparisons checked subdomains directly against base brand names (`gemini` flagged as close to another token, or `opera.com` compared without high-profile whitelisting / registrable domain alignment).
- **Solution ([`threat-detector.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/threat-detector.ts))**:
  - Expanded `HIGH_PROFILE_DOMAINS` and `KNOWN_BRANDS` (`legitDomains` arrays including `'opera.com'`, `'operasoftware.com'`, `'google.com'`, `'deepmind.google'`, `'gemini.com'`).
  - Implemented proper **Damerau-Levenshtein edit distance + QWERTY physical keyboard adjacency weighting** applied against registrable roots after verifying official subdomain ownership (`e62fcda`, `686f565`).

---

## 2. False Hardware Security Key Detection Without Physical Device (`3de9fb4`)
- **Problem**: macOS Onboarding & Security Settings allowed users to proceed through "Hardware Security Key Connected" flows even when no YubiKey or FIDO2 authenticator was physically attached (triggered by generic Bluetooth/HID peripherals or mock state).
- **Root Cause**: Lack of direct OS USB/HID registry enumeration checking the official FIDO Alliance HID Usage Page.
- **Solution ([`HardwareSecurityKeyService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/HardwareSecurityKeyService.swift#L26-L65))**:
  - Integrated `IOHIDManagerCreate` filtering explicitly for FIDO2 / U2F Usage Page **`0xF1D0`** (`kIOHIDDeviceUsagePageKey: 0xF1D0`), returning `ConnectedHardwareKeyInfo` only when genuine hardware security keys respond on the bus.

---

## 3. Password Health Merge Failures, Non-Persistent Ignore & Whitespace Search (`c2b49c7`, `72eb311`, `3963f36`, `3a1fd2f`)
- **Problem**:
  1. Clicking `Merge` on duplicate entries inside `PasswordHealthView` failed silently or dropped alternate passwords because computed group IDs regenerated on every SwiftUI pass (`c2b49c7`).
  2. Clicking `Ignore` reset after restarting the app because ignored IDs stayed in volatile view state (`72eb311` -> `3a1fd2f`).
  3. Typing leading spaces or multi-word queries (`"google work"`) in search failed to return entries (`3963f36`).
- **Solution**:
  - Gave reused/weak groups deterministic canonical IDs, wired Password Health merge to `smartMerge` while preserving alternate passwords in Custom Fields & Notes (`291e2c4`), saved `ignoredHealthIssueIds` inside encrypted `VaultSettings` (`VaultModels.swift` & `vault.ts`), and tokenized multi-term trimmed search queries cleanly across spaces (`3963f36`).

---

## 4. Import Format Gaps: `.1pux` Archives, Plain `.txt`/`.md` Notes & Delimiters (`b5e4c02`, `49657f2`)
- **Problem**: CSV imports from European localized exports (`;` delimiter) or tab-separated files parsed into a single column; `.1pux` 1Password archives failed because `.1pux` is a ZIP container; backup recovery code sheets stored as `.txt`/`.md` had no importer.
- **Solution**: Added ZIP extraction for `.1pux`, automatic delimiter inference (`;` / `,` / `\t`), and [`parseTextNote`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/parsers/index.ts#L44-L80) converting `.txt`/`.md`/`.note` exports into classified `secure_note` or interactive recovery-code vault items.

---

## 5. `JEV AI`: Dark Stencils Vanishing & Spotify / LinkedIn Plate Contrast (`7dcb5e5` -> `c023bc1`)
- **Problem**: Black-stroke transparent logos (GitHub, Apple, Spotify sound waves) became invisible against Kloak's dark charcoal surfaces, while padded square favicons inside circular containers suffered ugly white borders or corner clipping (`909d43f`, `94a3244`).
- **Root Cause**: A one-size-fits-all `<img src>` or SwiftUI background circle cannot distinguish translucent stencil silhouettes from full-bleed square app icons.
- **Solution ([`LogoService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/LogoService.swift), [`favicon-service.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/src/favicon-service.ts))**:
  - Built **JEV AI (Just-Enough Vision)** pixel luminance/transparency/edge-bleed inspection classifying every cached icon into **5 adaptive modes** (`standard`, `fullBleed`, `coloredSquircle`, `circleAdapted`, `brandPlate`) — giving LinkedIn its authentic brand blue backdrop (`1c6ceef`), mounting dark-stencil Spotify/Apple/GitHub marks on contrasting squircle plates (`94a3244`, `eaff4e4`), and porting identical rendering logic to Chrome (`c023bc1`).
