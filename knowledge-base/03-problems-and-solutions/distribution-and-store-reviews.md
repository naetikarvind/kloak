# Problems & Solutions: Store Reviews, Rejections & Multi-Platform Distribution

Complete ledger of every Chrome Web Store, Raycast Store, and F-Droid review hurdle encountered and resolved across releases.

---

## 1. Chrome Web Store Rejection History (`v1.0` -> `v1.3`)

Every single Web Store review blocker and its resolution:

| Stage / Violation | Exact Rejection / Issue | Root Cause | Resolution Applied |
| :--- | :--- | :--- | :--- |
| **Upload Validation (`7dd62b7`, `60493f2`)** | Manifest rejected due to `"key"` property | Local MV3 dev builds included fixed public key for consistent ID | [`pack-extension.mjs`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/scripts/pack-extension.mjs#L53-L61) automatically strips `"key"` when assembling production `.zip` |
| **Purple Nickel (`4bc690d`, `3dafad3`)** | Missing Privacy Policy disclosures on Chrome Web Store Dashboard | Initial privacy summary lacked explicit Collection, Handling, Storage, Sharing, and Zero-Server guarantees | Launched dedicated privacy portal [`privacy.html`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/website/public/privacy.html) with Sections 1–10 hosted on GitHub Pages |
| **Manifest Monotonicity (`58d0187`)** | Web Store rejected re-uploading `v1.2.0` after edits | Chrome Web Store forbids re-using an already submitted `version` string | Bumped version to `1.2.1`, then `1.3` across `manifest.json`, `CHROMEWEBSTORE.md`, macOS app, and website |
| **Missing Permission Justifications (`14a0d76`)** | Draft publish blocked: *"A justification for alarms / cookies / notifications is required."* | Adding `SessionGuardian` cookie expiry watches + MV3 service-worker timers required explicit Privacy Practices tab rationales | Documented scoped local-only justifications in `CHROMEWEBSTORE.md`, Privacy Practices draft fields, and `privacy.html` Section 6 |
| **Yellow Argon (`9e0c8ea` + Appeal)** | Violation **Spam & Keyword Stuffing**: quoted `"1Password, Bitwarden, Apple Passwords, Chrome CSV, LastPass, KeePass XML, or plain text/markdown files (.txt, .md, .note)"` | Enumerating third-party competitor trademarks & dotted file extensions inside the Store Description tripped automated Keyword Stuffing detection | Replaced the list with plain functional copy (`"Migrate existing logins, two-factor secrets, and encrypted notes effortlessly from standard CSV, JSON, XML, or plain text export files..."`), plus wrote a compliant **`< 1000`-character Appeal Note** in [`CHROMEWEBSTORE.md`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/browser-extension/CHROMEWEBSTORE.md) |

---

## 2. Raycast Store Review Compliance (`3d3686d`, `cdc157e`, `ad0f935`)

Submitting `packages/raycast-extension` triggered strict Raycast automated linters and reviewer feedback:
1. **Reserved Shortcut Conflict (`31a46b0`)**: Existing reveal-password shortcut conflicted with Raycast system bindings -> switched to **`cmd+shift+p`**.
2. **Author & Lockfile (`d6920c7`, `048be8b`)**: Set author explicitly to registered Raycast Store handle **`naetik_arvind`** and added standalone `package-lock.json` inside `packages/raycast-extension/`.
3. **6-Screenshot Metadata Limit (`cdc157e`)**: Raycast Store CI enforces at most 6 screenshots -> trimmed metadata gallery to **5 unique screenshots**.
4. **Icon Requirements & Changelog Enforcer (`5e6ddc5`, `ad0f935`)**: Added `512x512` light/dark icons + command icons + `CHANGELOG.md` and `README.md`.
5. **Security & Authenticator Polish (`3d3686d`)**: Responded to reviewer notes on loopback IPC scoping, authenticator code UX, and store documentation.

---

## 3. F-Droid Inclusion Setup (`7c20961`, `e7ddc57`)

Preparing `packages/android-app` for F-Droid reproducible open-source builds required strict FOSS packaging standards:
- **Reproducible Build Recipe**: Created [`fdroid/com.kloak.mobile.yml`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/fdroid/com.kloak.mobile.yml) pointing `subdir: packages/android-app/app` (`gradle: yes`).
- **Clean Version / Tag Alignment (`e7ddc57`)**: Bumped Android release tag and metadata cleanly to `v1.2.2` (`versionName: 1.2.2`, `versionCode: 1`).
- **FOSS Compliance**: Added root/app **MIT `LICENSE`**, rasterized Android `mipmap-*` launcher PNGs across `mdpi` through `xxxhdpi` (instead of binary proprietary blobs), and Fastlane summary/descriptions inside `packages/android-app/fdroid/`.

---

## 4. Windows Electron CI Packaging (`46e937a`, `c0d3f61`)

- Initial Windows CI builds failed on workspace dependency order and Electron builder version drift (`aceff94`, `c0d3f61`).
- **Resolution ([`.github/workflows/windows-build.yml`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/.github/workflows/windows-build.yml))**: Explicitly compiles `@kloak/core` and `@kloak/daemon` before `npm test`, pins `electronVersion: "31.7.7"`, and targets `x64` NSIS + Portable `.exe` builds cleanly on `windows-latest`.
