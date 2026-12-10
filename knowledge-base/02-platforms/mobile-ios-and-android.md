# Mobile Clients (`iOS` & `Android` + `F-Droid`)

Prompted during late development (Requests #365–370), Kloak added native iOS and Android apps engineered specifically to bring desktop vault credentials onto mobile keyboards and native system autofill sheets over **zero-cloud LAN sync (`kloak-lan-v1`)**.

---

## 1. iOS App & `KloakAutoFill` Extension ([`packages/ios-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app))

Built with **SwiftUI** and Apple **`AuthenticationServices`**, bundled via [`generate_ios_xcodeproj.py`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/generate_ios_xcodeproj.py):

### Key Components
- **Shared Framework Layer (`Sources/Shared/`)**:
  - `CryptoEngine.swift`, `VaultModels.swift`, `TOTPEngine.swift`, `DomainMatcher.swift`: Match the macOS/Node `@kloak/core` AES-256-GCM + PBKDF2-SHA256 format byte-for-byte.
  - `SharedVaultStorage.swift`: Uses iOS **App Group (`group.app.kloak.mobile`)** shared file container (`Kloak.entitlements` + `KloakAutoFill.entitlements`) and Keychain service `app.kloak.mobile.secrets` so both the main Kloak app and the sandboxed AutoFill extension access synced vaults safely.
  - `LanSyncClient.swift` & `LanSyncProtocol.swift`: Discovers `_kloak-sync._tcp` on the local Wi-Fi network, executes X25519 + HKDF-SHA256 pairing via QR scan or 6-digit PIN, and deterministically merges updates with desktop `KloakHelper`.
- **Main iOS App (`Sources/App/`)**:
  - [`KloakMobileApp.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/KloakMobileApp.swift), [`UnlockView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/UnlockView.swift), [`VaultListView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/VaultListView.swift), [`ItemDetailView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/ItemDetailView.swift), [`AddEditItemView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/AddEditItemView.swift), [`GeneratorView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/GeneratorView.swift), [`LanSyncView.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/Sources/App/LanSyncView.swift).
- **System AutoFill Provider ([`CredentialProviderViewController.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/ios-app/AutoFillExtension/CredentialProviderViewController.swift))**:
  - Subclasses `ASCredentialProviderViewController` (`KloakAutoFill`), surfacing matching logins directly inside Safari and iOS app QuickType keyboard bars (`ASPasswordCredential`), and copies active TOTP codes to `UIPasteboard` on autofill selection.

---

## 2. Android App, Gboard Inline Suggestions & F-Droid ([`packages/android-app/`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app))

Built in **Kotlin** using Android Jetpack, AndroidX Biometric, and Android 11+ Inline Autofill APIs:

### Cryptographic & Storage Stack
- [`KloakCrypto.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/crypto/KloakCrypto.kt), [`X25519.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/crypto/X25519.kt), [`TotpEngine.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/crypto/TotpEngine.kt): Pure Kotlin/JCA implementation matching RFC 7748/8410 DER wrappers and PBKDF2-SHA256 / AES-256-GCM parameters, verified by [`KloakCryptoUnitTest.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/test/java/com/kloak/mobile/KloakCryptoUnitTest.kt).
- [`VaultStorage.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/data/VaultStorage.kt) & [`MobileVaultRepository.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/data/MobileVaultRepository.kt): Encrypted local persistence wrapped with Android Keystore biometric unlock.
- [`LanSyncClient.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/sync/LanSyncClient.kt) & [`VaultMerge.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/sync/VaultMerge.kt): Bidirectional sync with tombstone preservation over `_kloak-sync._tcp`.

### Gboard & System Autofill ([`KloakAutofillService.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/autofill/KloakAutofillService.kt))
- `AssistStructureParser` traverses app views and browser `WebDomain` metadata (`DomainMatcher.kt`) to detect username/email/password `AutofillId` targets.
- **Gboard Inline Suggestion Strip (Android 11 / API 30+)**: Uses `InlineSuggestionsRequest` and `androidx.autofill.inline.v1.InlineSuggestionUi` so Kloak credentials appear directly inside **Gboard's suggestion strip** above the keyboard alongside standard dropdown datasets (`autofill_dataset_row.xml`) for older devices.
- **Biometric Gate ([`AutofillAuthActivity.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/autofill/AutofillAuthActivity.kt))**: If the vault is locked when a Gboard inline chip or dropdown item is tapped, `KloakAutofillService` launches `BiometricPrompt`, unlocks the `VaultKey` cleanly, fills both username and password fields, and optionally puts the live TOTP code on clipboard.

### F-Droid Distribution (`7c20961`)
- Packaged for F-Droid reproducible open-source builds via [`packages/android-app/fdroid/com.kloak.mobile.yml`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/fdroid/com.kloak.mobile.yml) (`versionName: 1.2.2`, `versionCode: 1`, `subdir: packages/android-app/app`, `gradle: yes`), MIT `LICENSE`, multi-density `ic_launcher` mipmap PNGs, and Fastlane store metadata under `packages/android-app/fdroid/`.
