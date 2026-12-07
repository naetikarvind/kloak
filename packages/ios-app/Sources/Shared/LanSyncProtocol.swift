import Foundation
import CryptoKit

// MARK: - Kloak E2EE LAN Sync Wire Protocol (`kloak-lan-v1`)
// Byte-compatible with @kloak/core TypeScript (`lan-sync-protocol.ts`) and Android Kotlin.

public enum LanSyncConstants {
    public static let protocolVersion = 1
    public static let defaultPort: UInt16 = 53154
    public static let serviceType = "_kloak-sync._tcp"
    public static let pairingTtlSeconds: TimeInterval = 180
    public static let maxClockSkewMs: Double = 120_000
    public static let replayWindowMs: Double = 300_000
}

public enum MobilePlatform: String, Codable, Sendable {
    case ios
    case android
    case desktop
}

public struct LanIdentity: Codable, Sendable {
    public var deviceId: String
    public var deviceName: String
    public var platform: MobilePlatform
    public var publicKeyBase64: String
    public var privateKeyBase64: String
}

public struct PairedDeviceRecord: Codable, Identifiable, Hashable, Sendable {
    public var id: String { deviceId }
    public var deviceId: String
    public var deviceName: String
    public var platform: MobilePlatform
    public var publicKeyBase64: String
    public var pairedAt: String
    public var lastSyncAt: String?
    public var revoked: Bool

    public init(
        deviceId: String,
        deviceName: String,
        platform: MobilePlatform,
        publicKeyBase64: String,
        pairedAt: String,
        lastSyncAt: String? = nil,
        revoked: Bool = false
    ) {
        self.deviceId = deviceId
        self.deviceName = deviceName
        self.platform = platform
        self.publicKeyBase64 = publicKeyBase64
        self.pairedAt = pairedAt
        self.lastSyncAt = lastSyncAt
        self.revoked = revoked
    }
}

public enum TombstoneKind: String, Codable, Sendable {
    case item
    case folder
}

public struct DeletedTombstone: Codable, Hashable, Sendable {
    public var id: String
    public var kind: TombstoneKind
    public var deletedAt: String

    public init(id: String, kind: TombstoneKind, deletedAt: String) {
        self.id = id
        self.kind = kind
        self.deletedAt = deletedAt
    }
}

public struct VaultMergeStats: Codable, Sendable {
    public var addedFromRemote: Int
    public var updatedFromRemote: Int
    public var keptLocal: Int
    public var removedByTombstone: Int
}

public struct PairingUriPayload: Codable, Sendable {
    public var hosts: [String]
    public var port: Int
    public var deviceId: String
    public var publicKeyBase64: String
    public var code: String
    public var deviceName: String
    public var uri: String
    public var expiresAt: String
}

public struct LanPairRequest: Codable, Sendable {
    public var deviceId: String
    public var deviceName: String
    public var platform: MobilePlatform
    public var publicKeyBase64: String
    public var proofHmacBase64: String
    public var nonceBase64: String
    public var timestampMs: Int64
}

public struct LanPairAckPayload: Codable, Sendable {
    public var macDeviceId: String
    public var macName: String
    public var macPublicKeyBase64: String
    public var pairedAt: String
}

public struct LanEncryptedEnvelope: Codable, Sendable {
    public var version: Int
    public var senderDeviceId: String
    public var nonceBase64: String
    public var ciphertextBase64: String
    public var tagBase64: String
}

public struct LanPairResponse: Codable, Sendable {
    public var status: String
    public var envelope: LanEncryptedEnvelope
}

public struct LanSyncInnerRequest: Codable, Sendable {
    public var requestId: String
    public var timestampMs: Int64
    public var action: String // "ping" | "sync"
    public var clientUpdatedAt: String?
    public var clientItems: [VaultItem]?
    public var clientFolders: [VaultFolder]?
    public var clientTombstones: [DeletedTombstone]?
    public var clientUnlocked: Bool?
}

public struct LanSyncInnerResponse: Codable, Sendable {
    public var requestId: String
    public var timestampMs: Int64
    public var macUnlocked: Bool
    public var macDeviceId: String
    public var macName: String
    public var vaultFile: VaultFile?
    public var items: [VaultItem]?
    public var folders: [VaultFolder]?
    public var tombstones: [DeletedTombstone]?
    public var vaultUpdatedAt: String?
    public var stats: VaultMergeStats?
    public var pendingMacUnlock: Bool?
}

public struct LanSyncStatusInfo: Codable, Sendable {
    public var running: Bool
    public var enabled: Bool
    public var port: Int
    public var hosts: [String]
    public var deviceId: String
    public var deviceName: String
    public var pairedCount: Int
    public var pairingActive: Bool
    public var pairingExpiresAt: String?
}

public enum LanProtocolError: Error, LocalizedError {
    case invalidKeyLength
    case invalidUri
    case pairingExpired
    case invalidProof
    case replayDetected
    case clockSkewRejected
    case untrustedDevice
    case invalidEnvelope

    public var errorDescription: String? {
        switch self {
        case .invalidKeyLength: return "X25519 keys must be 32 raw bytes."
        case .invalidUri: return "Invalid kloak-pair pairing URI."
        case .pairingExpired: return "Pairing session missing or expired."
        case .invalidProof: return "Pairing verification proof failed."
        case .replayDetected: return "Duplicate request or nonce rejected."
        case .clockSkewRejected: return "Request timestamp outside allowed clock skew."
        case .untrustedDevice: return "Untrusted or revoked mobile device."
        case .invalidEnvelope: return "Failed to decrypt or verify LAN envelope."
        }
    }
}

public final class LanCryptoCodec {
    public static func generateIdentity(deviceName: String, platform: MobilePlatform = .desktop) -> LanIdentity {
        let priv = Curve25519.KeyAgreement.PrivateKey()
        return LanIdentity(
            deviceId: UUID().uuidString.lowercased(),
            deviceName: deviceName,
            platform: platform,
            publicKeyBase64: priv.publicKey.rawRepresentation.base64EncodedString(),
            privateKeyBase64: priv.rawRepresentation.base64EncodedString()
        )
    }

    public static func computeSharedSecretData(myPrivateKeyBase64: String, peerPublicKeyBase64: String) throws -> Data {
        guard let privData = Data(base64Encoded: myPrivateKeyBase64),
              let pubData = Data(base64Encoded: peerPublicKeyBase64),
              privData.count == 32,
              pubData.count == 32 else {
            throw LanProtocolError.invalidKeyLength
        }
        let priv = try Curve25519.KeyAgreement.PrivateKey(rawRepresentation: privData)
        let pub = try Curve25519.KeyAgreement.PublicKey(rawRepresentation: pubData)
        let secret = try priv.sharedSecretFromKeyAgreement(with: pub)
        let rawSecret = secret.withUnsafeBytes { Data($0) }
        if rawSecret.allSatisfy({ $0 == 0 }) {
            throw LanProtocolError.invalidKeyLength
        }
        return rawSecret
    }

    public static func derivePairingKey(
        sharedSecretData: Data,
        pairingCode: String,
        macDeviceId: String,
        clientDeviceId: String
    ) -> SymmetricKey {
        let salt = Data("kloak-pair-v1".utf8)
        let info = Data("pair:\(pairingCode):\(macDeviceId):\(clientDeviceId)".utf8)
        return HKDF<SHA256>.deriveKey(
            inputKeyMaterial: SymmetricKey(data: sharedSecretData),
            salt: salt,
            info: info,
            outputByteCount: 32
        )
    }

    public static func deriveSessionKey(
        sharedSecretData: Data,
        macDeviceId: String,
        clientDeviceId: String
    ) -> SymmetricKey {
        let salt = Data("kloak-lan-sync-v1".utf8)
        let info = Data("session:\(macDeviceId):\(clientDeviceId)".utf8)
        return HKDF<SHA256>.deriveKey(
            inputKeyMaterial: SymmetricKey(data: sharedSecretData),
            salt: salt,
            info: info,
            outputByteCount: 32
        )
    }

    public static func computePairingProofHmac(
        pairingKey: SymmetricKey,
        macDeviceId: String,
        clientDeviceId: String,
        nonceBase64: String,
        timestampMs: Int64
    ) -> String {
        let msg = Data("\(macDeviceId):\(clientDeviceId):\(nonceBase64):\(timestampMs)".utf8)
        let code = HMAC<SHA256>.authenticationCode(for: msg, using: pairingKey)
        return Data(code).base64EncodedString()
    }

    public static func verifyPairingProofHmac(
        pairingKey: SymmetricKey,
        macDeviceId: String,
        clientDeviceId: String,
        nonceBase64: String,
        timestampMs: Int64,
        providedBase64: String
    ) -> Bool {
        guard let provided = Data(base64Encoded: providedBase64) else { return false }
        let msg = Data("\(macDeviceId):\(clientDeviceId):\(nonceBase64):\(timestampMs)".utf8)
        return HMAC<SHA256>.isValidAuthenticationCode(provided, authenticating: msg, using: pairingKey)
    }

    public static func sealEnvelope<T: Encodable>(
        key: SymmetricKey,
        senderDeviceId: String,
        payload: T
    ) throws -> LanEncryptedEnvelope {
        let nonce = AES.GCM.Nonce()
        let plaintext = try JSONEncoder().encode(payload)
        let aad = Data("kloak-lan-v1:\(senderDeviceId)".utf8)
        let sealed = try AES.GCM.seal(plaintext, using: key, nonce: nonce, authenticating: aad)
        return LanEncryptedEnvelope(
            version: LanSyncConstants.protocolVersion,
            senderDeviceId: senderDeviceId,
            nonceBase64: Data(nonce).base64EncodedString(),
            ciphertextBase64: sealed.ciphertext.base64EncodedString(),
            tagBase64: sealed.tag.base64EncodedString()
        )
    }

    public static func openEnvelope<T: Decodable>(
        key: SymmetricKey,
        envelope: LanEncryptedEnvelope,
        as type: T.Type
    ) throws -> T {
        guard envelope.version == LanSyncConstants.protocolVersion,
              let nonceData = Data(base64Encoded: envelope.nonceBase64),
              let cipherData = Data(base64Encoded: envelope.ciphertextBase64),
              let tagData = Data(base64Encoded: envelope.tagBase64) else {
            throw LanProtocolError.invalidEnvelope
        }
        let nonce = try AES.GCM.Nonce(data: nonceData)
        let aad = Data("kloak-lan-v1:\(envelope.senderDeviceId)".utf8)
        let box = try AES.GCM.SealedBox(nonce: nonce, ciphertext: cipherData, tag: tagData)
        let plaintext = try AES.GCM.open(box, using: key, authenticating: aad)
        return try JSONDecoder().decode(T.self, from: plaintext)
    }

    public static func generatePairingCode() -> String {
        let value = Int.random(in: 0..<1_000_000)
        return String(format: "%06d", value)
    }

    public static func buildPairingUri(
        hosts: [String],
        port: Int,
        deviceId: String,
        publicKeyBase64: String,
        code: String,
        deviceName: String
    ) -> String {
        var comps = URLComponents()
        comps.scheme = "kloak-pair"
        comps.host = "v1"
        comps.queryItems = [
            URLQueryItem(name: "hosts", value: hosts.joined(separator: ",")),
            URLQueryItem(name: "port", value: String(port)),
            URLQueryItem(name: "deviceId", value: deviceId),
            URLQueryItem(name: "pk", value: publicKeyBase64),
            URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "name", value: deviceName)
        ]
        return comps.string ?? ""
    }
}

public final class LanReplayGuard {
    private var seen = [String: Double]()
    private let lock = NSLock()

    public init() {}

    public func checkAndRecord(requestId: String, nonceBase64: String, timestampMs: Int64) throws {
        let nowMs = Date().timeIntervalSince1970 * 1000.0
        if abs(nowMs - Double(timestampMs)) > LanSyncConstants.maxClockSkewMs {
            throw LanProtocolError.clockSkewRejected
        }

        lock.lock()
        defer { lock.unlock() }
        let cutoff = nowMs - LanSyncConstants.replayWindowMs
        seen = seen.filter { $0.value >= cutoff }
        let key = "\(requestId):\(nonceBase64)"
        if seen[key] != nil {
            throw LanProtocolError.replayDetected
        }
        seen[key] = nowMs
    }
}

// MARK: - Deterministic Cross-Device Timestamp & Tombstone Merge

public enum VaultSyncMerge {
    public static func parseISODate(_ raw: String?) -> Date? {
        guard let raw = raw, !raw.isEmpty else { return nil }
        let frac = ISO8601DateFormatter()
        frac.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = frac.date(from: raw) { return d }

        let std = ISO8601DateFormatter()
        std.formatOptions = [.withInternetDateTime]
        return std.date(from: raw)
    }

    public static func formatISODate(_ date: Date = Date()) -> String {
        let fmt = ISO8601DateFormatter()
        fmt.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return fmt.string(from: date)
    }

    public static func normalizeTombstones(
        _ input: [DeletedTombstone],
        now: Date = Date(),
        retentionDays: Double = 30
    ) -> [DeletedTombstone] {
        let cutoff = now.timeIntervalSince1970 - retentionDays * 86400.0
        var latestByKey = [String: DeletedTombstone]()

        for t in input where !t.id.isEmpty {
            let ts = parseISODate(t.deletedAt)?.timeIntervalSince1970 ?? 0
            guard ts >= cutoff else { continue }
            let key = "\(t.kind.rawValue):\(t.id)"
            if let existing = latestByKey[key] {
                let existingTs = parseISODate(existing.deletedAt)?.timeIntervalSince1970 ?? 0
                if ts > existingTs {
                    latestByKey[key] = t
                }
            } else {
                latestByKey[key] = t
            }
        }
        return latestByKey.values.sorted { "\($0.kind.rawValue):\($0.id)" < "\($1.kind.rawValue):\($1.id)" }
    }

    public static func merge(
        localItems: [VaultItem],
        localFolders: [VaultFolder],
        remoteItems: [VaultItem],
        remoteFolders: [VaultFolder],
        tombstones: [DeletedTombstone],
        now: Date = Date()
    ) -> (items: [VaultItem], folders: [VaultFolder], tombstones: [DeletedTombstone], stats: VaultMergeStats) {
        let cleanTombstones = normalizeTombstones(tombstones, now: now)
        var itemTombstone = [String: TimeInterval]()
        var folderTombstone = [String: TimeInterval]()
        for t in cleanTombstones {
            let ts = parseISODate(t.deletedAt)?.timeIntervalSince1970 ?? 0
            switch t.kind {
            case .item:
                itemTombstone[t.id] = max(itemTombstone[t.id] ?? 0, ts)
            case .folder:
                folderTombstone[t.id] = max(folderTombstone[t.id] ?? 0, ts)
            }
        }

        var localMap = [String: VaultItem]()
        for item in localItems { localMap[item.id] = item }
        var remoteMap = [String: VaultItem]()
        for item in remoteItems { remoteMap[item.id] = item }

        let allIds = Set(localMap.keys).union(remoteMap.keys)
        var mergedItems: [VaultItem] = []
        var stats = VaultMergeStats(addedFromRemote: 0, updatedFromRemote: 0, keptLocal: 0, removedByTombstone: 0)

        for id in allIds {
            let local = localMap[id]
            let remote = remoteMap[id]
            let winner: VaultItem
            let source: String

            if let l = local, let r = remote {
                let lTs = parseISODate(l.updatedAt)?.timeIntervalSince1970 ?? 0
                let rTs = parseISODate(r.updatedAt)?.timeIntervalSince1970 ?? 0
                if rTs > lTs {
                    winner = r
                    source = "remote-update"
                } else {
                    winner = l
                    source = "local"
                }
            } else if let l = local {
                winner = l
                source = "local"
            } else if let r = remote {
                winner = r
                source = "remote-new"
            } else {
                continue
            }

            if let delTs = itemTombstone[id] {
                let winTs = parseISODate(winner.updatedAt)?.timeIntervalSince1970 ?? 0
                if delTs >= winTs {
                    stats.removedByTombstone += 1
                    continue
                }
            }

            mergedItems.append(winner)
            switch source {
            case "local": stats.keptLocal += 1
            case "remote-new": stats.addedFromRemote += 1
            default: stats.updatedFromRemote += 1
            }
        }

        // Preserve stable sort by updatedAt descending
        mergedItems.sort {
            (parseISODate($0.updatedAt)?.timeIntervalSince1970 ?? 0) >
            (parseISODate($1.updatedAt)?.timeIntervalSince1970 ?? 0)
        }

        var folderMap = [String: VaultFolder]()
        for f in localFolders where folderTombstone[f.id] == nil {
            folderMap[f.id] = f
        }
        for f in remoteFolders where folderTombstone[f.id] == nil && folderMap[f.id] == nil {
            folderMap[f.id] = f
        }

        return (mergedItems, Array(folderMap.values).sorted { $0.name < $1.name }, cleanTombstones, stats)
    }
}
