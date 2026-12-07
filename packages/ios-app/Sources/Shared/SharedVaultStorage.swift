import Foundation
import Security
import CryptoKit

public struct PairedMacRecord: Codable, Sendable, Equatable {
    public var deviceId: String
    public var deviceName: String
    public var publicKeyBase64: String
    public var hosts: [String]
    public var port: Int
    public var pairedAt: String
    public var lastSyncAt: String?

    public init(
        deviceId: String,
        deviceName: String,
        publicKeyBase64: String,
        hosts: [String],
        port: Int,
        pairedAt: String,
        lastSyncAt: String? = nil
    ) {
        self.deviceId = deviceId
        self.deviceName = deviceName
        self.publicKeyBase64 = publicKeyBase64
        self.hosts = hosts
        self.port = port
        self.pairedAt = pairedAt
        self.lastSyncAt = lastSyncAt
    }
}

public struct MobileSyncMetadata: Codable, Sendable {
    public var hasPendingChanges: Bool
    public var lastSyncAt: String?
    public var lastSyncSummary: String?
    public var biometricsEnabled: Bool

    public init(
        hasPendingChanges: Bool = false,
        lastSyncAt: String? = nil,
        lastSyncSummary: String? = nil,
        biometricsEnabled: Bool = true
    ) {
        self.hasPendingChanges = hasPendingChanges
        self.lastSyncAt = lastSyncAt
        self.lastSyncSummary = lastSyncSummary
        self.biometricsEnabled = biometricsEnabled
    }
}

public final class SharedVaultStorage: @unchecked Sendable {
    public static let shared = SharedVaultStorage()
    public static let appGroupIdentifier = "group.app.kloak.mobile"
    private static let keychainService = "app.kloak.mobile.secrets"
    private static let vaultKeyAccount = "vault-key-v1"

    private let fm = FileManager.default
    private let lock = NSLock()

    public var containerDirectory: URL {
        if let groupURL = fm.containerURL(forSecurityApplicationGroupIdentifier: Self.appGroupIdentifier) {
            try? fm.createDirectory(at: groupURL, withIntermediateDirectories: true)
            return groupURL
        }
        let appSupport = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? fm.temporaryDirectory
        let dir = appSupport.appendingPathComponent("KloakMobile", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }

    public var vaultFileURL: URL { containerDirectory.appendingPathComponent("vault.kloak") }
    public var lanIdentityURL: URL { containerDirectory.appendingPathComponent("lan-identity.json") }
    public var pairedMacURL: URL { containerDirectory.appendingPathComponent("paired-mac.json") }
    public var tombstonesURL: URL { containerDirectory.appendingPathComponent("sync-tombstones.json") }
    public var metadataURL: URL { containerDirectory.appendingPathComponent("sync-meta.json") }
    private var fallbackKeyURL: URL { containerDirectory.appendingPathComponent(".vault-key.bin") }

    public func hasVaultFile() -> Bool {
        fm.fileExists(atPath: vaultFileURL.path)
    }

    public func loadVaultFile() -> VaultFile? {
        lock.lock()
        defer { lock.unlock() }
        guard let data = try? Data(contentsOf: vaultFileURL) else { return nil }
        return try? JSONDecoder().decode(VaultFile.self, from: data)
    }

    public func saveVaultFile(_ file: VaultFile) throws {
        lock.lock()
        defer { lock.unlock() }
        let data = try JSONEncoder().encode(file)
        try data.write(to: vaultFileURL, options: [.atomic, .completeFileProtectionUnlessOpen])
    }

    public func loadOrCreateLanIdentity(deviceName: String, platform: MobilePlatform = .ios) -> LanIdentity {
        lock.lock()
        defer { lock.unlock() }
        if let data = try? Data(contentsOf: lanIdentityURL),
           let loaded = try? JSONDecoder().decode(LanIdentity.self, from: data),
           !loaded.deviceId.isEmpty {
            return loaded
        }
        let created = LanCryptoCodec.generateIdentity(deviceName: deviceName, platform: platform)
        if let data = try? JSONEncoder().encode(created) {
            try? data.write(to: lanIdentityURL, options: [.atomic, .completeFileProtectionUnlessOpen])
        }
        return created
    }

    public func loadPairedMac() -> PairedMacRecord? {
        lock.lock()
        defer { lock.unlock() }
        guard let data = try? Data(contentsOf: pairedMacURL) else { return nil }
        return try? JSONDecoder().decode(PairedMacRecord.self, from: data)
    }

    public func savePairedMac(_ record: PairedMacRecord?) {
        lock.lock()
        defer { lock.unlock() }
        guard let record = record else {
            try? fm.removeItem(at: pairedMacURL)
            return
        }
        if let data = try? JSONEncoder().encode(record) {
            try? data.write(to: pairedMacURL, options: [.atomic, .completeFileProtectionUnlessOpen])
        }
    }

    public func loadTombstones() -> [DeletedTombstone] {
        lock.lock()
        defer { lock.unlock() }
        guard let data = try? Data(contentsOf: tombstonesURL),
              let raw = try? JSONDecoder().decode([DeletedTombstone].self, from: data) else { return [] }
        return VaultSyncMerge.normalizeTombstones(raw)
    }

    public func saveTombstones(_ list: [DeletedTombstone]) {
        lock.lock()
        defer { lock.unlock() }
        let normalized = VaultSyncMerge.normalizeTombstones(list)
        if let data = try? JSONEncoder().encode(normalized) {
            try? data.write(to: tombstonesURL, options: [.atomic, .completeFileProtectionUnlessOpen])
        }
    }

    public func loadMetadata() -> MobileSyncMetadata {
        lock.lock()
        defer { lock.unlock() }
        guard let data = try? Data(contentsOf: metadataURL),
              let loaded = try? JSONDecoder().decode(MobileSyncMetadata.self, from: data) else {
            return MobileSyncMetadata()
        }
        return loaded
    }

    public func saveMetadata(_ meta: MobileSyncMetadata) {
        lock.lock()
        defer { lock.unlock() }
        if let data = try? JSONEncoder().encode(meta) {
            try? data.write(to: metadataURL, options: [.atomic, .completeFileProtectionUnlessOpen])
        }
    }

    // MARK: - Keychain / Shared Secret Persistence (App + AutoFill Extension)

    @discardableResult
    public func storeBiometricVaultKey(_ keyData: Data) -> Bool {
        let baseQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.keychainService,
            kSecAttrAccount as String: Self.vaultKeyAccount
        ]
        SecItemDelete(baseQuery as CFDictionary)

        var insert = baseQuery
        insert[kSecValueData as String] = keyData
        insert[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(insert as CFDictionary, nil)
        if status == errSecSuccess {
            try? fm.removeItem(at: fallbackKeyURL)
            return true
        }

        // Fallback protected file inside App Group container for extension parity if keychain entitlements are unsigned in Simulator
        do {
            try keyData.write(to: fallbackKeyURL, options: [.atomic, .completeFileProtection])
            return true
        } catch {
            return false
        }
    }

    public func loadBiometricVaultKey() -> Data? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.keychainService,
            kSecAttrAccount as String: Self.vaultKeyAccount,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecSuccess, let data = result as? Data {
            return data
        }
        return try? Data(contentsOf: fallbackKeyURL)
    }

    public func clearBiometricVaultKey() {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.keychainService,
            kSecAttrAccount as String: Self.vaultKeyAccount
        ]
        SecItemDelete(query as CFDictionary)
        try? fm.removeItem(at: fallbackKeyURL)
    }
}
