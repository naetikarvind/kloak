import Foundation
import CryptoKit
import LocalAuthentication
import Combine

@MainActor
public final class MobileVaultStore: ObservableObject {
    public static let shared = MobileVaultStore()

    @Published public var hasVault: Bool = false
    @Published public var isUnlocked: Bool = false
    @Published public var items: [VaultItem] = []
    @Published public var folders: [VaultFolder] = []
    @Published public var settings: VaultSettings = .default
    @Published public var metadata: MobileSyncMetadata
    @Published public var lastError: String? = nil

    private var vaultKey: SymmetricKey?
    private var cachedHeader: VaultHeader?
    private let storage = SharedVaultStorage.shared

    private init() {
        self.hasVault = storage.hasVaultFile()
        self.metadata = storage.loadMetadata()
    }

    public var hasBiometricKeyAvailable: Bool {
        metadata.biometricsEnabled && storage.loadBiometricVaultKey() != nil && storage.hasVaultFile()
    }

    public func refreshFromDiskState() {
        self.hasVault = storage.hasVaultFile()
        self.metadata = storage.loadMetadata()
    }

    public func createLocalVault(masterPassword: String, enableBiometrics: Bool = true) async throws {
        guard masterPassword.count >= 8 else {
            throw NSError(domain: "KloakMobile", code: 1, userInfo: [NSLocalizedDescriptionKey: "Master password must be at least 8 characters."])
        }
        let saltHex = CryptoEngine.shared.generateSalt(byteCount: 16)
        let newKey = CryptoEngine.shared.generateVaultKey()
        let keyData = CryptoEngine.shared.keyToData(newKey)
        let unlockKey = await Task.detached(priority: .userInitiated) {
            CryptoEngine.shared.deriveKey(password: masterPassword, saltHex: saltHex, iterations: 600_000)
        }.value

        let wrapped = try CryptoEngine.shared.encrypt(key: unlockKey, plaintext: keyData)
        let header = VaultHeader(
            kloakVersion: "1.2.1",
            formatVersion: 1,
            kdf: KdfParams(algorithm: "PBKDF2-SHA256", iterations: 600_000, salt: saltHex),
            wrappedVaultKey: wrapped,
            createdAt: VaultSyncMerge.formatISODate()
        )
        let initialFolders = [
            VaultFolder(id: "f_work", name: "Work"),
            VaultFolder(id: "f_personal", name: "Personal")
        ]
        var initialSettings = VaultSettings.default
        initialSettings.biometricsEnabled = enableBiometrics
        let payload = VaultPayload(
            version: 1,
            items: [],
            folders: initialFolders,
            settings: initialSettings,
            updatedAt: VaultSyncMerge.formatISODate()
        )
        let payloadData = try JSONEncoder().encode(payload)
        let encPayload = try CryptoEngine.shared.encrypt(key: newKey, plaintext: payloadData)
        let file = VaultFile(header: header, encryptedPayload: encPayload)
        try storage.saveVaultFile(file)

        if enableBiometrics {
            _ = storage.storeBiometricVaultKey(keyData)
        } else {
            storage.clearBiometricVaultKey()
        }
        metadata.biometricsEnabled = enableBiometrics
        storage.saveMetadata(metadata)

        self.vaultKey = newKey
        self.cachedHeader = header
        self.items = []
        self.folders = initialFolders
        self.settings = initialSettings
        self.hasVault = true
        self.isUnlocked = true
        self.lastError = nil
        DomainMatcher.syncCredentialIdentityStore(items: [])
    }

    public func unlock(masterPassword: String) async -> Bool {
        guard !masterPassword.isEmpty else {
            lastError = "Enter your master password."
            return false
        }
        guard let vaultFile = storage.loadVaultFile() else {
            lastError = "No synced vault yet. Pair with your Mac over Wi-Fi first."
            return false
        }

        let header = vaultFile.header
        let decoded: (SymmetricKey, VaultPayload)? = await Task.detached(priority: .userInitiated) {
            let unlockKey = CryptoEngine.shared.deriveKey(
                password: masterPassword,
                saltHex: header.kdf.salt,
                iterations: header.kdf.iterations
            )
            guard let vaultKeyData = try? CryptoEngine.shared.decrypt(key: unlockKey, container: header.wrappedVaultKey) else {
                return nil
            }
            let symKey = CryptoEngine.shared.keyFromData(vaultKeyData)
            guard let plain = try? CryptoEngine.shared.decrypt(key: symKey, container: vaultFile.encryptedPayload),
                  let payload = try? JSONDecoder().decode(VaultPayload.self, from: plain) else {
                return nil
            }
            return (symKey, payload)
        }.value

        guard let (symKey, payload) = decoded else {
            self.lastError = "Incorrect master password."
            return false
        }

        self.vaultKey = symKey
        self.cachedHeader = header
        self.items = payload.items
        self.folders = payload.folders
        self.settings = payload.settings
        self.hasVault = true
        self.isUnlocked = true
        self.lastError = nil

        if metadata.biometricsEnabled {
            _ = storage.storeBiometricVaultKey(CryptoEngine.shared.keyToData(symKey))
        }
        DomainMatcher.syncCredentialIdentityStore(items: payload.items)
        return true
    }

    public func unlockWithBiometrics(reason: String = "Unlock your Kloak offline vault") async -> Bool {
        guard let vaultFile = storage.loadVaultFile(),
              let keyData = storage.loadBiometricVaultKey() else {
            lastError = "Biometric session unavailable. Unlock with Master Password."
            return false
        }

        let ctx = LAContext()
        var authError: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthentication, error: &authError) else {
            lastError = authError?.localizedDescription ?? "Biometric authentication unavailable."
            return false
        }

        let ok: Bool = await withCheckedContinuation { cont in
            ctx.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { success, _ in
                cont.resume(returning: success)
            }
        }
        guard ok else {
            lastError = "Authentication cancelled."
            return false
        }

        let symKey = CryptoEngine.shared.keyFromData(keyData)
        guard let plain = try? CryptoEngine.shared.decrypt(key: symKey, container: vaultFile.encryptedPayload),
              let payload = try? JSONDecoder().decode(VaultPayload.self, from: plain) else {
            lastError = "Stored biometric key mismatch. Enter master password."
            return false
        }

        self.vaultKey = symKey
        self.cachedHeader = vaultFile.header
        self.items = payload.items
        self.folders = payload.folders
        self.settings = payload.settings
        self.hasVault = true
        self.isUnlocked = true
        self.lastError = nil
        DomainMatcher.syncCredentialIdentityStore(items: payload.items)
        return true
    }

    public func lock() {
        vaultKey = nil
        items = []
        folders = []
        isUnlocked = false
    }

    public func setBiometricsEnabled(_ enabled: Bool) {
        metadata.biometricsEnabled = enabled
        if enabled, let key = vaultKey {
            _ = storage.storeBiometricVaultKey(CryptoEngine.shared.keyToData(key))
        } else if !enabled {
            storage.clearBiometricVaultKey()
        }
        storage.saveMetadata(metadata)
    }

    // MARK: - CRUD & Offline Mutation Tracking

    public func saveItem(_ item: VaultItem) {
        guard isUnlocked else { return }
        var copy = item
        copy.updatedAt = VaultSyncMerge.formatISODate()
        if let idx = items.firstIndex(where: { $0.id == copy.id }) {
            items[idx] = copy
        } else {
            items.insert(copy, at: 0)
        }
        metadata.hasPendingChanges = true
        persistEncryptedVault()
    }

    public func moveToTrash(id: String) {
        guard isUnlocked, let idx = items.firstIndex(where: { $0.id == id }) else { return }
        items[idx].trashed = true
        items[idx].updatedAt = VaultSyncMerge.formatISODate()
        metadata.hasPendingChanges = true
        persistEncryptedVault()
    }

    public func restoreItem(id: String) {
        guard isUnlocked, let idx = items.firstIndex(where: { $0.id == id }) else { return }
        items[idx].trashed = false
        items[idx].updatedAt = VaultSyncMerge.formatISODate()
        metadata.hasPendingChanges = true
        persistEncryptedVault()
    }

    public func deletePermanently(id: String) {
        guard isUnlocked else { return }
        var tombstones = storage.loadTombstones()
        tombstones.append(DeletedTombstone(id: id, kind: .item, deletedAt: VaultSyncMerge.formatISODate()))
        storage.saveTombstones(tombstones)
        items.removeAll { $0.id == id }
        metadata.hasPendingChanges = true
        persistEncryptedVault()
    }

    private func persistEncryptedVault() {
        storage.saveMetadata(metadata)
        guard let symKey = vaultKey else { return }
        let header = cachedHeader ?? storage.loadVaultFile()?.header
        guard let validHeader = header else { return }

        let payload = VaultPayload(
            version: 1,
            items: items,
            folders: folders,
            settings: settings,
            updatedAt: VaultSyncMerge.formatISODate()
        )
        do {
            let encoded = try JSONEncoder().encode(payload)
            let enc = try CryptoEngine.shared.encrypt(key: symKey, plaintext: encoded)
            let file = VaultFile(header: validHeader, encryptedPayload: enc)
            try storage.saveVaultFile(file)
            self.hasVault = true
            DomainMatcher.syncCredentialIdentityStore(items: items)
        } catch {
            self.lastError = "Failed saving local vault: \(error.localizedDescription)"
        }
    }

    // MARK: - LAN Sync Application

    public func applyServerSyncResponse(_ response: LanSyncInnerResponse) {
        if let serverTombstones = response.tombstones {
            storage.saveTombstones(storage.loadTombstones() + serverTombstones)
        }

        if response.macUnlocked, let remoteItems = response.items, let remoteFolders = response.folders {
            let tombstones = storage.loadTombstones()
            if isUnlocked {
                let merged = VaultSyncMerge.merge(
                    localItems: self.items,
                    localFolders: self.folders,
                    remoteItems: remoteItems,
                    remoteFolders: remoteFolders,
                    tombstones: tombstones
                )
                self.items = merged.items
                self.folders = merged.folders
                if let diskHeader = response.vaultFile?.header {
                    self.cachedHeader = diskHeader
                }
                if let serverFile = response.vaultFile {
                    try? storage.saveVaultFile(serverFile)
                }
                persistEncryptedVault()
                metadata.hasPendingChanges = false
            } else if let serverFile = response.vaultFile {
                try? storage.saveVaultFile(serverFile)
                metadata.hasPendingChanges = false
            }
        } else if let serverFile = response.vaultFile {
            // Preserve local pending mutations if Mac is locked and mobile is unlocked with offline edits
            if isUnlocked && metadata.hasPendingChanges {
                if metadata.lastSyncSummary == nil {
                    metadata.lastSyncSummary = "Mac locked — unlock Kloak on Mac to push mobile edits"
                }
            } else {
                try? storage.saveVaultFile(serverFile)
                if let symKey = vaultKey,
                   let plain = try? CryptoEngine.shared.decrypt(key: symKey, container: serverFile.encryptedPayload),
                   let decoded = try? JSONDecoder().decode(VaultPayload.self, from: plain) {
                    self.cachedHeader = serverFile.header
                    self.items = decoded.items
                    self.folders = decoded.folders
                    self.settings = decoded.settings
                    DomainMatcher.syncCredentialIdentityStore(items: decoded.items)
                }
            }
        }

        self.hasVault = storage.hasVaultFile()
        metadata.lastSyncAt = VaultSyncMerge.formatISODate()
        if !(response.pendingMacUnlock ?? false) {
            metadata.lastSyncSummary = "Synced with \(response.macName)"
            metadata.hasPendingChanges = false
        } else {
            metadata.lastSyncSummary = "Pulled vault — unlock Kloak on \(response.macName) to upload mobile changes"
        }
        storage.saveMetadata(metadata)
    }
}
