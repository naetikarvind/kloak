# Product Website & Privacy Portal (`packages/website` -> `docs/`)

Kloak's public web presence (`https://naetikarvind.github.io/kloak/`) and standalone **Privacy Policy** (`https://naetikarvind.github.io/kloak/privacy.html`) are engineered in React, TypeScript, and Vite inside [`packages/website/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website), compiling static GitHub Pages output directly into [`docs/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/docs).

---

## 1. Obsidian Liquid Glass Design Evolution

Iterative visual upgrades (Requests #371–#390, modeled architecturally after clean macOS utility showcases like `getdroppy.app`) shaped the current single-page Showcase + Privacy portal:

- **Live WebCrypto `GradientAscii` Hero Backdrop ([`GradientAscii.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/GradientAscii.tsx))**:
  - Generates real pseudo-random ciphertext character streams in the browser via **WebCrypto (`crypto.subtle.encrypt` `AES-256-GCM`)** layered behind the hero fold with smooth radial gradients — visualizing actual cryptographic entropy rather than static decorative text.
- **Kinetic Typography (`VariableProximity.tsx` & `TextPressure.tsx`)**:
  - Section headers respond fluidly to cursor proximity via [`VariableProximity.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/VariableProximity.tsx), while hero/display slogans flex weight and width under [`TextPressure.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/TextPressure.tsx).
- **Hybrid Open-Up Navbar ([`Navbar.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/Navbar.tsx) & [`CardNav.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/CardNav.tsx))**:
  - Top-level direct links for **Generator**, **Compare**, **Privacy**, paired with interactive expanding card/drawer menus for **macOS App**, **Browser Extension**, and **Download** options (built specifically after user review feedback in Screen Recording `2026-12-08` to balance quick navigation with rich platform previews).
- **Interactive Specular Micro-Interactions ([`SpecularButton.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/SpecularButton.tsx), [`DecryptedText.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/DecryptedText.tsx))**:
  - Specular highlight sheen buttons across CTAs and restored `DecryptedText` scramble-reveal effects inside the interactive [`GeneratorDemo.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/GeneratorDemo.tsx).

---

## 2. Apple-Style Auto-Advancing Product Showcases

Using authentic screenshots captured directly from running builds (`packages/website/public/screenshots/`):

- **macOS App Feature Stage ([`MacOSShowcaseSection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/MacOSShowcaseSection.tsx))**:
  - Powered by [`AppleCarouselStage.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/reactbits/AppleCarouselStage.tsx) (auto-advancing timer with Apple-style pill switcher dots / play-pause control):
    - `macos-vault-main.png`: 3-column Liquid Glass Vault & 2FA rings
    - `macos-quick-autofill.png`: System-wide `⌘\` Quick Autofill Popup over external apps
    - `macos-session-watch.png`: Session Watch live TTL dashboard
    - `macos-password-health.png`: Dark glass Password Health & 1-click Merge audit
- **Browser Extension Feature Stage ([`ExtensionShowcaseSection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/ExtensionShowcaseSection.tsx))**:
  - Auto-cycling showcase covering `ext-inpage-autofill.png`, `ext-popup-vault.png`, `ext-popup-sessions.png`, `ext-popup-generator.png`, and `ext-sidepanel-session.png`.
- **Supporting Sections**:
  - [`Hero.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/Hero.tsx), [`StatsRibbon.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/StatsRibbon.tsx), [`ArchitectureSection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/ArchitectureSection.tsx), [`ComparisonSection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/ComparisonSection.tsx), [`DownloadsSection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/DownloadsSection.tsx), [`PrivacySummarySection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/PrivacySummarySection.tsx), [`FaqSection.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/FaqSection.tsx), [`Footer.tsx`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/src/components/Footer.tsx).

---

## 3. Standalone Chrome Web Store Privacy Portal ([`privacy.html`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/public/privacy.html))

Hosted both at `/privacy.html` and `/privacy/index.html` (`3097c4c` fixed nested route relative links back to `/`) with an obsidian glass UI matching the main site:

- **Sections 1–10** explicitly comply with Chrome Web Store Limited Use & Privacy Disclosure requirements:
  1. Data Handling & Collection Summary (zero telemetry, zero remote servers)
  2. Data Storage & Security (`~/.kloak/vault.kloak`, local loopback IPC, Touch ID Keychain wrapping)
  3. Data Sharing & Third Parties (never sold/shared; optional user-initiated RDAP/DoH certificate checks or iCloud encrypted blob sync)
  4. Single Purpose & Localhost Architecture
  5. Encryption Standards & Local Zero-Knowledge Flow
  6. **Explicit MV3 Permission Justifications** (updated for `v1.3` (`14a0d76`), including dedicated disclosures for `cookies`, `alarms`, `notifications`, `storage`, `tabs`, `activeTab`, `nativeMessaging`, `sidePanel`, `clipboardWrite`, `<all_urls>`)
  7. Browser Support (`Chrome`, `Brave`, `Arc`, `Edge`, `Opera`, `Firefox`)
  8. User Rights & Data Deletion
  9. Policy Updates
  10. Developer Contact & Source Transparency (`github.com/naetikarvind/kloak`)
