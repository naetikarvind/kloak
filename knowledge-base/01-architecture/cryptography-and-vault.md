# Cryptography, Vault Schema & Secret Lifecycle

Every Kloak client reads and writes an identical JSON-wrapped encrypted vault format stored by default at `~/.kloak/vault.kloak` on POSIX systems or `%APPDATA%\Kloak\vault.kloak` on Windows ([`vault-manager.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/storage/vault-manager.ts#L49-L57)).

---

## 1. Two-Key Envelope Architecture

Kloak separates **authentication key derivation** from **payload encryption** so master passwords can be rotated or paired with Touch ID / hardware keys without re-encrypting the entire vault item payload ([`cipher.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/crypto/cipher.ts), [`vault.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/models/vault.ts#L205-L249)):

```mermaid
flowchart LR
    MP["Master Password + 32-byte Salt"] -->|"PBKDF2-HMAC-SHA256 (600,000 iters)"| KWK["256-bit Key Wrapping Key (KWK)"]
    VK["Random 256-bit VaultKey"] -->|"AES-256-GCM (96-bit IV, 128-bit Tag)"| WrappedVK["header.wrappedVaultKey"]
    KWK -->|wraps| WrappedVK
    VaultJSON["VaultPayload JSON (items, folders, settings)"] -->|"AES-256-GCM encrypted by VaultKey"| EncPayload["encryptedPayload"]
```

### Exact Implementation Parameters

| Component | `@kloak/core` ([`cipher.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/crypto/cipher.ts)) | macOS & iOS (`CryptoEngine.swift`) | Android (`KloakCrypto.kt`) |
| :--- | :--- | :--- | :--- |
| **Symmetric Cipher** | `AES-256-GCM` (`256`-bit key, `12`-byte IV, `16`-byte tag) | Apple `CryptoKit.AES.GCM` (`32`-byte key, `12`-byte IV, `16`-byte tag) | `javax.crypto` `AES/GCM/NoPadding` |
| **Key Derivation Function** | `PBKDF2-HMAC-SHA256`, `600,000` iterations, `32`-byte salt | `CommonCrypto` `CCKeyDerivationPBKDF` (`kCCPBKDF2` + `kCCPRFHmacAlgSHA256`), `600,000` iterations (`generateSalt` defaults to `16` bytes, reads header salt length on unlock) | `SecretKeyFactory` `PBKDF2WithHmacSHA256`, `600,000` iterations |
| **Encoding in JSON** | Hex strings (`iv`, `ciphertext`, `tag`, `salt`) | Hex strings (`iv`, `ciphertext`, `tag`, `salt`) | Hex strings |
| **Schema KDF Enum** | [`KdfParams`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/models/vault.ts#L205-L211) declares `'PBKDF2-SHA256' \| 'Argon2id'` | Matches cross-platform vault header | Matches cross-platform vault header |

> **Implementation Note:** Although UI/website copy and `KdfParams` reference `'Argon2id'`, all active TypeScript, Swift, and Kotlin vault engines currently execute `PBKDF2-HMAC-SHA256` at `600,000` iterations (`DEFAULT_PBKDF2_ITERATIONS = 600000`) for cross-platform parity without external native Argon2 bindings.

---

## 2. Touch ID & Apple Keychain Envelope Unlock

On macOS (`Kloak.app` and `KloakHelper`), users can unlock with Touch ID instead of retyping their Master Password on every launch:

1. Upon opt-in (or post-unlock sync), the decrypted **256-bit `VaultKey` (never the master password)** is stored in the user's macOS Keychain via [`KeychainManager.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/KeychainManager.swift#L12-L73).
2. Service identifier is `"app.kloak.vault"`; account name is cleanly partitioned by process role so the app and helper never stomp each other's ACL:
   - GUI app (`Kloak.app`): `"master_key_envelope"`
   - Background daemon (`KloakHelper` / `#if KLOAK_HELPER` or `com.kloak.helper`): `"helper_master_key_envelope"`
3. Touch ID verification runs through [`BiometricAuth.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/BiometricAuth.swift) (`LocalAuthentication` `LAContext`). Upon biometric approval, `KeychainManager.retrieveKey()` restores `VaultKey` into memory and decrypts `encryptedPayload` in milliseconds.

---

## 3. FIDO2 / U2F Hardware Security Keys

Hardware key enrollment is tracked inside `VaultHeader.hardwareKey` ([`vault.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/models/vault.ts#L219-L235)):

- **Modes**: `'hardware_only'` or `'password_plus_hardware'`.
- **Envelope Wrapping**: Stores a parallel `wrappedHardwareKey: EncryptedContainer` alongside `wrappedVaultKey`, plus a `32`-byte hex `salt` and `HardwareKeyCredential[]` (`id`, `publicKey`, `algorithm` COSE ID such as `-7` ES256 / `-8` Ed25519, `transports`, `prfEnabled`).
- **Physical Detection (`IOHIDManager`)**: On macOS, [`HardwareSecurityKeyService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/HardwareSecurityKeyService.swift#L26-L65) queries the macOS I/O Kit HID registry strictly for FIDO usage page **`0xF1D0`** (`kIOHIDDeviceUsagePageKey: 0xF1D0`) to verify an authentic physical FIDO2 / U2F token is attached before enrollment.

---

## 4. Vault Payload Data Model

Inside the decrypted `VaultPayload` ([`vault.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/models/vault.ts#L6-L203)), items share a canonical structure unified across macOS, Extension, iOS, Android, and Raycast:

- **Canonical `ItemType` Values**:
  1. `login` (usernames, passwords, URLs, 2FA TOTP secrets, `usedRecoveryCodes`, `sessionPolicy`, `passwordHistory`)
  2. `secure_note` (encrypted plaintext/markdown notes & parsed recovery code sheets)
  3. `card` (`CardDetails`: cardholder name, number, brand, expiration, CVV)
  4. `identity` (`IdentityDetails`: name, email, phone, address, passport, SSN)
  5. `email_alias` (`AliasDetails`: masked `aliasEmail`, `forwardTo`, `provider`)
  6. `authenticator` (`AuthenticatorDetails`: issuer, `totp`/`hotp`, algorithm, digits, period, counter)
  7. `oauth` (`OAuthDetails`: provider, scopes, PKCE `codeVerifier`/`codeChallenge`, tokens, expiry)

- **Default Security Settings** (`DEFAULT_SETTINGS` in [`vault-manager.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/storage/vault-manager.ts#L59-L78)):
  - `autoLockMinutes: 5` (activity resets timer across IPC & UI actions)
  - `clearClipboardSeconds: 30`
  - `defaultPasswordLength: 20`
  - `sessionMonitorEnabled: true`, `defaultSessionWarnMinutes: 5`, `defaultHardMaxLifetimeMinutes: 480`

---

## 5. Password Generation, TOTP & Memory Hygiene

- **Cryptographic Randomness**: Uses Node `crypto.randomInt` / WebCrypto `crypto.getRandomValues` / Swift `SecRandomCopyBytes` (rejection-sampled CSPRNG without modulo bias) for random strings, pins, and EFF diceware passphrases.
- **RFC 6238 TOTP**: Computes 6/8-digit HMAC-SHA1/256/512 OTP codes over 30-second windows with live remaining-second countdowns (`totp.ts`, `TOTPEngine.swift`, `TotpEngine.kt`).
- **Memory Zeroization**: When locking (manual lock, auto-lock timer, or process termination), `VaultManager` overwrites the in-memory `activeVaultKey` `Buffer` with zeros via `zeroizeBuffer()` and drops `decryptedPayload`.
- **Developer Mode (`⌘⌥K`)**: [`DevModeManager.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/DevModeManager.swift) provides isolated diagnostic inspection without exposing production secrets over external logs.
