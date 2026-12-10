# Zero-Knowledge LAN Sync (`kloak-lan-v1`)

To synchronize credentials directly between macOS/desktop vaults and Android or iOS devices **without any cloud relay**, Kloak implements a custom authenticated local-network synchronization protocol named **`kloak-lan-v1`** ([`lan-sync-protocol.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/sync/lan-sync-protocol.ts), [`LanSyncService.swift`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/macos-app/Sources/KloakApp/Services/LanSyncService.swift), [`LanSyncClient.kt`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/android-app/app/src/main/java/com/kloak/mobile/sync/LanSyncClient.kt)).

---

## 1. Discovery & Protocol Constants

| Parameter | Value / Specification | Purpose |
| :--- | :--- | :--- |
| **Protocol Version** | `kloak-lan-v1` (`LAN_SYNC_PROTOCOL_VERSION = 1`) | Wire format compatibility identifier |
| **mDNS / Bonjour Service** | `_kloak-sync._tcp` | Automatic zero-config LAN peer discovery (`NWListener` / `NsdManager`) |
| **Default TCP Port** | `53154` (`LAN_SYNC_DEFAULT_PORT`) | Persistent listener inside `KloakHelper` & `@kloak/daemon` (`LanSyncServer`) |
| **Pairing Code TTL** | `180,000 ms` (3 minutes) | Limits QR/6-digit PIN pairing session window (`LAN_PAIRING_TTL_MS`) |
| **Clock Skew Limit** | `±120,000 ms` (2 minutes) | Prevents stale/future timestamp manipulation (`LAN_MAX_CLOCK_SKEW_MS`) |
| **Replay Window** | `300,000 ms` (5 minutes) | Nonce cache drops replayed packets (`LAN_REPLAY_WINDOW_MS`) |

Persisted peer state on desktop lives in `~/.kloak/lan-identity.json`, `~/.kloak/paired-devices.json`, and `~/.kloak/sync-tombstones.json`.

---

## 2. Cryptographic Pairing & Authenticated Envelopes

```mermaid
sequenceDiagram
    participant Desktop as KloakHelper (_kloak-sync._tcp :53154)
    participant Mobile as iOS / Android Kloak App

    Note over Desktop: Generate ephemeral Pairing Code / QR payload (TTL 3m)<br/>+ permanent X25519 Identity Keypair
    Mobile->>Desktop: Discover via mDNS (_kloak-sync._tcp) or manual host:53154
    Mobile->>Desktop: Pair Request + Mobile X25519 Public Key (SPKI DER)
    Desktop->>Desktop: ECDH (X25519 RFC 7748) -> Shared Secret<br/>HKDF-SHA256 -> Session Sync Key
    Desktop-->>Mobile: Pair Response + HMAC-SHA256 Proof bound to Pairing Code
    Note over Desktop,Mobile: Both persist shared peer trust in paired-devices.json / Keystore
    loop Vault Sync Exchange
        Mobile->>Desktop: Request / Push Diff Envelope<br/>(AES-256-GCM + Timestamp + Nonce)
        Desktop->>Desktop: Verify Timestamp <= 120s & Nonce unseen
        Desktop->>Desktop: mergeVaultStates(local, remote, tombstones)
        Desktop-->>Mobile: Signed & AES-256-GCM Encrypted Merged State
    end
```

### Wire-Format Interoperability
- **X25519 Key Encoding**: Uses **RFC 7748** raw 32-byte keys wrapped with standard **RFC 8410** ASN.1 SPKI/PKCS#8 DER prefixes so Node `crypto`, Apple `CryptoKit.Curve25519.KeyAgreement`, and Android `X25519.kt` compute bit-identical shared secrets without third-party native libraries.
- **Session Key Derivation**: `HKDF-SHA256` derives a dedicated symmetric encryption key from the ECDH secret and pairing salt/info context.
- **Pairing Proof**: `HMAC-SHA256` proves knowledge of the ephemeral out-of-band pairing code / QR secret before permanent device pairing is committed.

---

## 3. Deterministic Bidirectional Merge (`vault-merge.ts`)

Instead of overwriting one device's database with another's ("last writer wins on the whole file"), `mergeVaultStates` ([`vault-merge.ts`](file:///Users/naetikarvind/.gemini/antigravity/scratch/kloak/packages/core/src/sync/vault-merge.ts#L77-L182)) merges items and folders individually across desktop (`vault-merge.ts`), iOS (`MobileVaultStore`), and Android (`VaultMerge.kt`):

1. **Per-Item Timestamp Resolution**: Compares ISO-8601 `updatedAt` timestamps on each `VaultItem` and `VaultFolder`; newer mutations win cleanly even when two different credentials were edited offline on separate devices.
2. **Soft-Trash Propagation**: Moving an item to Trash (`trashed: true`) updates `updatedAt` so the trash state replicates reliably.
3. **Permanent Delete Tombstones (`DeletedTombstone`)**:
   - Permanently deleting an item or folder records `{ id, kind: 'item' | 'folder', deletedAt }` in `sync-tombstones.json`.
   - When an offline peer later connects still holding that item with an `updatedAt <= deletedAt`, `mergeVaultStates` suppresses the zombie item instead of resurrecting it (`removedByTombstone`).
   - `normalizeTombstones` prunes tombstones older than `tombstoneRetentionDays` (default **30 days**) to keep metadata bounded.
