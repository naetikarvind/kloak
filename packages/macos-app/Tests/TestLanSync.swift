import Foundation
import CryptoKit

@main
struct TestLanSync {
    static func main() throws {
        print("=== Running Kloak macOS Swift LAN Sync & Merge Tests ===")

        // 1. Curve25519 X25519 Key Agreement + HKDF + AES-GCM Envelope Round-trip
        let mac = LanCryptoCodec.generateIdentity(deviceName: "MacBook Pro", platform: .desktop)
        let phone = LanCryptoCodec.generateIdentity(deviceName: "iPhone 17 Pro", platform: .ios)
        let pin = LanCryptoCodec.generatePairingCode()
        assert(pin.count == 6, "Expected 6-digit PIN")

        let macSS = try LanCryptoCodec.computeSharedSecretData(myPrivateKeyBase64: mac.privateKeyBase64, peerPublicKeyBase64: phone.publicKeyBase64)
        let phoneSS = try LanCryptoCodec.computeSharedSecretData(myPrivateKeyBase64: phone.privateKeyBase64, peerPublicKeyBase64: mac.publicKeyBase64)
        assert(macSS == phoneSS, "X25519 shared secrets must match identically")

        let macPairKey = LanCryptoCodec.derivePairingKey(sharedSecretData: macSS, pairingCode: pin, macDeviceId: mac.deviceId, clientDeviceId: phone.deviceId)
        let phonePairKey = LanCryptoCodec.derivePairingKey(sharedSecretData: phoneSS, pairingCode: pin, macDeviceId: mac.deviceId, clientDeviceId: phone.deviceId)
        let nonce = Data((0..<12).map { UInt8($0) }).base64EncodedString()
        let ts = Int64(Date().timeIntervalSince1970 * 1000)
        let proof = LanCryptoCodec.computePairingProofHmac(pairingKey: phonePairKey, macDeviceId: mac.deviceId, clientDeviceId: phone.deviceId, nonceBase64: nonce, timestampMs: ts)
        assert(
            LanCryptoCodec.verifyPairingProofHmac(pairingKey: macPairKey, macDeviceId: mac.deviceId, clientDeviceId: phone.deviceId, nonceBase64: nonce, timestampMs: ts, providedBase64: proof),
            "HMAC pairing proof failed verification"
        )

        let ack = LanPairAckPayload(macDeviceId: mac.deviceId, macName: mac.deviceName, macPublicKeyBase64: mac.publicKeyBase64, pairedAt: VaultSyncMerge.formatISODate())
        let sealed = try LanCryptoCodec.sealEnvelope(key: macPairKey, senderDeviceId: mac.deviceId, payload: ack)
        let opened = try LanCryptoCodec.openEnvelope(key: phonePairKey, envelope: sealed, as: LanPairAckPayload.self)
        assert(opened.macDeviceId == mac.deviceId && opened.macName == "MacBook Pro", "Opened envelope payload mismatch")
        print("✓ X25519 + HKDF + HMAC + AES-GCM sealed/opened cleanly.")

        // 2. Replay Guard
        let guardObj = LanReplayGuard()
        try guardObj.checkAndRecord(requestId: "req-1", nonceBase64: nonce, timestampMs: ts)
        var replayBlocked = false
        do {
            try guardObj.checkAndRecord(requestId: "req-1", nonceBase64: nonce, timestampMs: ts)
        } catch LanProtocolError.replayDetected {
            replayBlocked = true
        }
        assert(replayBlocked, "Replay guard failed to block duplicate request")
        print("✓ Replay protection verified.")

        // 3. Deterministic Bidirectional Merge + Fractional ISO-8601 + Tombstone pruning
        let olderLocal = VaultItem(
            id: "shared-1",
            type: .login,
            title: "Figma",
            username: "designer@kloak.app",
            password: "OldPassword1",
            urls: ["https://figma.com"],
            updatedAt: "2026-12-06T10:00:00Z"
        )
        let newerRemote = VaultItem(
            id: "shared-1",
            type: .login,
            title: "Figma",
            username: "designer@kloak.app",
            password: "UpdatedOnPhonePassword2!",
            urls: ["https://figma.com"],
            updatedAt: "2026-12-07T08:15:30.250Z"
        )
        let purged = VaultItem(
            id: "purged-1",
            type: .login,
            title: "Deleted Site",
            urls: [],
            trashed: true,
            updatedAt: "2026-12-06T09:00:00Z"
        )
        let tombstone = DeletedTombstone(id: "purged-1", kind: .item, deletedAt: "2026-12-06T12:00:00.000Z")
        let refNow = VaultSyncMerge.parseISODate("2026-12-07T12:00:00Z")!

        let merged = VaultSyncMerge.merge(
            localItems: [olderLocal, purged],
            localFolders: [VaultFolder(id: "f1", name: "Work")],
            remoteItems: [newerRemote],
            remoteFolders: [VaultFolder(id: "f2", name: "Mobile")],
            tombstones: [tombstone],
            now: refNow
        )

        assert(merged.items.count == 1, "Expected purged item to be removed")
        assert(merged.items.first?.password == "UpdatedOnPhonePassword2!", "Expected fractional ISO-8601 newer item to win")
        assert(merged.folders.count == 2, "Expected folders union")
        assert(merged.stats.updatedFromRemote == 1 && merged.stats.removedByTombstone == 1, "Merge stats mismatch")
        print("✓ Bidirectional merge & tombstone tests passed.")
    }
}
