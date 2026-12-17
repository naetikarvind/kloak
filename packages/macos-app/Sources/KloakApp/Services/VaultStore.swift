import Foundation
import SwiftUI
import CryptoKit
import Combine

@MainActor
public final class VaultStore: ObservableObject {
    public static let shared = VaultStore()

    // MARK: - Published State
    @Published public var isUnlocked: Bool = false
    @Published public var hasVault: Bool = false
    @Published public var items: [VaultItem] = []
    @Published public var folders: [VaultFolder] = []
    @Published public var settings: VaultSettings = .default
    @Published public var lastError: String? = nil
    @Published public var ignoredHealthIssueIds: Set<String> = []
    @Published public var isClientMode: Bool = false
    @Published public var isHelperConnected: Bool = false
    @Published public var deepLinkRequest: DeepLinkRequest? = nil
    public var lastSyncedRevision: UInt64 = 0
    private var lastTouchSentAt: Date = .distantPast

    public struct DeepLinkRequest: Equatable, Sendable {
        public let id: UUID
        public let itemId: String?
        public let preferLoginsTab: Bool

        public init(id: UUID = UUID(), itemId: String?, preferLoginsTab: Bool = true) {
            self.id = id
            self.itemId = itemId
            self.preferLoginsTab = preferLoginsTab
        }
    }

    public func requestOpenCredential(id itemId: String?, preferLoginsTab: Bool = true) {
        self.deepLinkRequest = DeepLinkRequest(itemId: itemId, preferLoginsTab: preferLoginsTab)
    }

    public var ignoredReusedGroupIds: Set<String> {
        get { ignoredHealthIssueIds }
        set { ignoredHealthIssueIds = newValue }
    }

    public func ignoreHealthIssue(id: String) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.ignoreHealthIssue", params: ["id": .string(id)])
            return
        }
        ignoredHealthIssueIds.insert(id)
        settings.ignoredHealthIssueIds = Array(ignoredHealthIssueIds)
        UserDefaults.standard.set(Array(ignoredHealthIssueIds), forKey: "kloak.ignoredHealthIssueIds")
        if isUnlocked {
            saveVault()
        }
        recordUserActivity()
    }

    public func unignoreHealthIssue(id: String) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.unignoreHealthIssue", params: ["id": .string(id)])
            return
        }
        ignoredHealthIssueIds.remove(id)
        settings.ignoredHealthIssueIds = Array(ignoredHealthIssueIds)
        UserDefaults.standard.set(Array(ignoredHealthIssueIds), forKey: "kloak.ignoredHealthIssueIds")
        if isUnlocked {
            saveVault()
        }
        recordUserActivity()
    }

    public func ignoreReusedGroup(id: String) {
        ignoreHealthIssue(id: id)
    }

    public func unignoreReusedGroup(id: String) {
        unignoreHealthIssue(id: id)
    }

    // MARK: - Private State
    private var vaultKey: SymmetricKey? = nil
    private var sessionVaultKey: SymmetricKey? = nil
    private var cachedHeader: VaultHeader? = nil
    private var autoLockTimer: Timer? = nil
    private var lastActivityTime: Date = Date()

    public static let vaultDirectoryURL: URL = {
        let home = FileManager.default.homeDirectoryForCurrentUser
        return home.appendingPathComponent(".kloak", isDirectory: true)
    }()

    public static let vaultFileURL: URL = {
        return vaultDirectoryURL.appendingPathComponent("vault.kloak", isDirectory: false)
    }()

    public init() {
        if let cached = UserDefaults.standard.stringArray(forKey: "kloak.ignoredHealthIssueIds") {
            self.ignoredHealthIssueIds = Set(cached)
        }
        checkVaultExistence()
        NotificationCenter.default.addObserver(
            forName: NSNotification.Name("KloakVaultRemoteChangeNotification"),
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor [weak self] in
                _ = await self?.reloadFromDiskIfUnlocked()
            }
        }
    }

    private func syncIgnoredIssuesFromLoadedSettings() {
        var allIgnored = Set(self.settings.ignoredHealthIssueIds)
        if let cached = UserDefaults.standard.stringArray(forKey: "kloak.ignoredHealthIssueIds") {
            allIgnored.formUnion(cached)
        }
        self.ignoredHealthIssueIds = allIgnored
        self.settings.ignoredHealthIssueIds = Array(allIgnored)
        UserDefaults.standard.set(Array(allIgnored), forKey: "kloak.ignoredHealthIssueIds")
    }

    // MARK: - Vault Existence Check

    public func checkVaultExistence() {
        if isClientMode {
            refreshSnapshotFromHelperSync()
            return
        }
        let fm = FileManager.default
        _ = ICloudSyncService.shared.ensureLocalRegularVaultFile()
        if fm.fileExists(atPath: Self.vaultFileURL.path) {
            self.hasVault = true
            return
        }

        // Auto-discover iCloud vault on secondary / newly installed devices
        if ICloudSyncService.shared.hasCloudVaultAvailable {
            if ICloudSyncService.shared.connectToExistingCloudVault() {
                self.hasVault = fm.fileExists(atPath: Self.vaultFileURL.path)
                return
            }
        }

        self.hasVault = false
    }

    private func readVaultFileData() throws -> Data {
        _ = ICloudSyncService.shared.ensureLocalRegularVaultFile()
        let url = Self.vaultFileURL
        do {
            return try Data(contentsOf: url)
        } catch let firstErr as NSError {
            let resolved = url.resolvingSymlinksInPath()
            if resolved != url, let coordinated = try? ICloudSyncService.coordinatedReadData(from: resolved) {
                return coordinated
            }
            if firstErr.domain == NSCocoaErrorDomain && (firstErr.code == NSFileReadNoPermissionError || firstErr.code == 256 || firstErr.code == 257) {
                let targetDesc = resolved.path.contains("com~apple~CloudDocs")
                    ? "macOS blocked background access to the iCloud-linked vault file. Open Kloak once to migrate ~/.kloak/vault.kloak locally."
                    : firstErr.localizedDescription
                throw NSError(
                    domain: firstErr.domain,
                    code: firstErr.code,
                    userInfo: [NSLocalizedDescriptionKey: targetDesc]
                )
            }
            throw firstErr
        }
    }

    // MARK: - Vault Creation (First Launch)

    public func createVault(
        masterPassword: String,
        enableBiometrics: Bool = true,
        seedSampleData: Bool = true,
        importedItems: [VaultItem] = [],
        connectedAccounts: [OnboardingAccountConnection] = [],
        keychainSyncEnabled: Bool = false,
        accessibilityAutofillEnabled: Bool = true,
        hardwareKeyEnabled: Bool = false,
        hardwareKeyName: String? = nil,
        hardwareKeyUnlockMode: String = "hardware_only",
        hardwareKeyEnrolledDate: String? = nil
    ) async throws {
        if isClientMode {
            let paramsPayload = HelperCreateVaultParams(
                masterPassword: masterPassword,
                enableBiometrics: enableBiometrics,
                seedSampleData: seedSampleData,
                importedItems: importedItems,
                connectedAccounts: connectedAccounts,
                keychainSyncEnabled: keychainSyncEnabled,
                accessibilityAutofillEnabled: accessibilityAutofillEnabled,
                hardwareKeyEnabled: hardwareKeyEnabled,
                hardwareKeyName: hardwareKeyName,
                hardwareKeyUnlockMode: hardwareKeyUnlockMode,
                hardwareKeyEnrolledDate: hardwareKeyEnrolledDate
            )
            let paramsDict = AnyCodableValue.encodeValue(paramsPayload)?.dictionaryValue ?? [:]
            let result = await performHelperRpcAsync(method: "vault.create", params: paramsDict, timeoutSeconds: 45.0)
            if case .failure(let err) = result {
                throw NSError(domain: "KloakVault", code: err.code, userInfo: [NSLocalizedDescriptionKey: err.message])
            }
            return
        }

        guard !masterPassword.isEmpty else {
            throw NSError(domain: "KloakVault", code: 1, userInfo: [NSLocalizedDescriptionKey: "Master password cannot be empty."])
        }

        // 1. Ensure ~/.kloak directory exists
        try FileManager.default.createDirectory(at: Self.vaultDirectoryURL, withIntermediateDirectories: true)

        // 2. Generate random 16-byte salt and random 32-byte Vault Key
        let saltHex = CryptoEngine.shared.generateSalt(byteCount: 16)
        let newVaultKey = CryptoEngine.shared.generateVaultKey()
        let vaultKeyData = CryptoEngine.shared.keyToData(newVaultKey)

        // 3. Derive Unlock Key from master password with PBKDF2 (600,000 iterations)
        let unlockKey = await Task.detached(priority: .userInitiated) {
            CryptoEngine.shared.deriveKey(password: masterPassword, saltHex: saltHex, iterations: 600_000)
        }.value

        // 4. Wrap the Vault Key with the Unlock Key
        let wrappedVaultKey = try CryptoEngine.shared.encrypt(key: unlockKey, plaintext: vaultKeyData)

        // 5. Construct Header
        let header = VaultHeader(
            kloakVersion: "1.0",
            formatVersion: 1,
            kdf: KdfParams(algorithm: "pbkdf2-sha256", iterations: 600_000, salt: saltHex),
            wrappedVaultKey: wrappedVaultKey,
            createdAt: ISO8601DateFormatter().string(from: Date())
        )

        // 6. Construct initial Settings and Accounts
        var initialSettings = VaultSettings.default
        initialSettings.biometricsEnabled = enableBiometrics
        initialSettings.keychainSyncEnabled = keychainSyncEnabled
        initialSettings.accessibilityAutofillEnabled = accessibilityAutofillEnabled
        initialSettings.hardwareKeyEnabled = hardwareKeyEnabled
        initialSettings.hardwareKeyName = hardwareKeyName
        initialSettings.hardwareKeyUnlockMode = hardwareKeyUnlockMode
        initialSettings.hardwareKeyEnrolledDate = hardwareKeyEnrolledDate
        #if !KLOAK_HELPER
        AccessibilityAutofillService.shared.updateHotkeyConfig(
            keyCode: initialSettings.autofillHotkeyKeyCode,
            modifiers: initialSettings.autofillHotkeyModifiers,
            enabled: accessibilityAutofillEnabled
        )
        #endif
        UserDefaults.standard.set(enableBiometrics || keychainSyncEnabled, forKey: "kloak.biometricUnlockAllowed")

        if let firstConnected = connectedAccounts.first(where: { $0.isConnected }) {
            initialSettings.connectedAccountProvider = firstConnected.provider.rawValue
            initialSettings.connectedAccountEmail = firstConnected.email
            initialSettings.isAccountConnected = true
            initialSettings.connectedAccountToken = firstConnected.token
        }

        let initialFolders: [VaultFolder] = [
            VaultFolder(id: "f_dev", name: "Development"),
            VaultFolder(id: "f_fin", name: "Finance"),
            VaultFolder(id: "f_rec", name: "Recovery"),
            VaultFolder(id: "f_import", name: "Imported")
        ]

        var finalItems: [VaultItem] = []
        if seedSampleData {
            finalItems.append(contentsOf: Self.defaultSeedItems)
        }
        for var imported in importedItems {
            // Only apply system/developer heuristic filter to raw unauthenticated Keychain items (which lack passwords).
            // Never drop user-imported items from files, cloud providers, or items with explicit passwords.
            let isUserCredential = imported.password != nil ||
                                  imported.tags.contains("Apple Passwords") ||
                                  imported.tags.contains("Google Chrome") ||
                                  imported.tags.contains("Bitwarden") ||
                                  imported.tags.contains("1Password") ||
                                  imported.tags.contains("KeePass") ||
                                  imported.tags.contains("Proton Pass") ||
                                  imported.tags.contains("Dashlane") ||
                                  imported.tags.contains("LastPass") ||
                                  imported.tags.contains("File Import") ||
                                  imported.tags.contains("Google") ||
                                  imported.tags.contains("Proton") ||
                                  imported.tags.contains("Microsoft")

            if !isUserCredential && KeychainManager.isSystemOrDeveloperItem(
                server: imported.urls.first ?? "",
                service: imported.title,
                account: imported.username ?? "",
                label: imported.title
            ) {
                continue
            }
            imported.title = KeychainManager.cleanTitle(imported.title)
            if let noteText = imported.notes, (
                noteText.contains("Discovered from macOS Keychain") ||
                noteText.contains("Import via Passwords.csv") ||
                noteText == "Imported from Apple Passwords"
            ) {
                imported.notes = nil
            }
            if !imported.tags.contains("Imported") {
                imported.tags.append("Imported")
            }
            if !finalItems.contains(where: { $0.title == imported.title && $0.username == imported.username }) {
                finalItems.append(imported)
            }
        }

        let payload = VaultPayload(
            version: 1,
            items: finalItems,
            folders: initialFolders,
            settings: initialSettings,
            updatedAt: ISO8601DateFormatter().string(from: Date())
        )

        // 7. Encrypt Payload with Vault Key
        let payloadData = try JSONEncoder().encode(payload)
        let encryptedPayload = try CryptoEngine.shared.encrypt(key: newVaultKey, plaintext: payloadData)

        // 8. Write complete VaultFile atomically
        let vaultFile = VaultFile(header: header, encryptedPayload: encryptedPayload)
        let fileData = try JSONEncoder().encode(vaultFile)
        let destinationURL = Self.vaultFileURL.resolvingSymlinksInPath()
        try fileData.write(to: destinationURL, options: .atomic)
        try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: destinationURL.path)
        ICloudSyncService.shared.pushLocalVaultToCloudIfEnabled()

        // 9. Store in Keychain for biometric unlock if requested and keychain sync enabled
        if enableBiometrics && keychainSyncEnabled {
            _ = KeychainManager.shared.storeKey(keyData: vaultKeyData)
        } else {
            KeychainManager.shared.clearKey()
        }

        // 10. Update in-memory state
        self.vaultKey = newVaultKey
        self.cachedHeader = header
        self.items = finalItems
        self.folders = initialFolders
        self.settings = initialSettings
        self.hasVault = true
        self.isUnlocked = true
        self.lastError = nil
        LogoService.shared.prefetchLogos(for: finalItems)

        startAutoLockTimer()
        SessionMonitorService.shared.syncWithVault()
    }

    // MARK: - Unlock with Master Password

    public func unlock(password: String) async -> Bool {
        guard !password.isEmpty else { return false }
        if isClientMode {
            let res = await performHelperRpcAsync(
                method: "vault.unlock",
                params: ["masterPassword": .string(password)],
                timeoutSeconds: 15.0
            )
            if case .failure(let err) = res {
                self.lastError = err.message
                return false
            }
            return self.isUnlocked
        }
        guard FileManager.default.fileExists(atPath: Self.vaultFileURL.path) else {
            self.lastError = "Vault file not found."
            return false
        }

        do {
            let data = try readVaultFileData()
            let vaultFile = try JSONDecoder().decode(VaultFile.self, from: data)
            let header = vaultFile.header

            // Perform key derivation & decryption on background thread to prevent UI freezing
            let result: (SymmetricKey, VaultPayload)? = try await Task.detached(priority: .userInitiated) {
                let unlockKey = CryptoEngine.shared.deriveKey(
                    password: password,
                    saltHex: header.kdf.salt,
                    iterations: header.kdf.iterations
                )

                // 1. Unwrap Vault Key
                guard let vaultKeyData = try? CryptoEngine.shared.decrypt(key: unlockKey, container: header.wrappedVaultKey) else {
                    return nil
                }
                let unwrappedVaultKey = CryptoEngine.shared.keyFromData(vaultKeyData)

                // 2. Decrypt Payload
                let decryptedPayloadData = try CryptoEngine.shared.decrypt(key: unwrappedVaultKey, container: vaultFile.encryptedPayload)
                let payload = try JSONDecoder().decode(VaultPayload.self, from: decryptedPayloadData)
                return (unwrappedVaultKey, payload)
            }.value

            guard let (unwrappedVaultKey, payload) = result else {
                self.lastError = "Incorrect master password."
                return false
            }

            // Success - sanitize items to purge any previously imported developer registrations, system items, or app safe storage keys, and strip title prefixes
            var sanitizedItems: [VaultItem] = []
            var didModify = false

            for var item in payload.items {
                if KeychainManager.isSystemOrDeveloperItem(
                    server: item.urls.first ?? "",
                    service: item.title,
                    account: item.username ?? "",
                    label: item.title
                ) {
                    didModify = true
                    continue
                }

                let cleanedTitle = KeychainManager.cleanTitle(item.title)
                if cleanedTitle != item.title {
                    item.title = cleanedTitle
                    didModify = true
                }

                if let noteText = item.notes, (
                    noteText.contains("Discovered from macOS Keychain") ||
                    noteText.contains("Import via Passwords.csv") ||
                    noteText == "Imported from Apple Passwords"
                ) {
                    item.notes = nil
                    didModify = true
                }

                sanitizedItems.append(item)
            }

            self.vaultKey = unwrappedVaultKey
            self.sessionVaultKey = unwrappedVaultKey
            self.cachedHeader = header
            self.items = sanitizedItems
            self.folders = payload.folders
            self.settings = payload.settings
            self.syncIgnoredIssuesFromLoadedSettings()
            LogoService.shared.prefetchLogos(for: sanitizedItems)
            #if !KLOAK_HELPER
            AccessibilityAutofillService.shared.updateHotkeyConfig(
                keyCode: payload.settings.autofillHotkeyKeyCode,
                modifiers: payload.settings.autofillHotkeyModifiers,
                enabled: payload.settings.accessibilityAutofillEnabled
            )
            #endif
            self.isUnlocked = true
            self.lastError = nil

            if didModify {
                self.saveVault()
            }

            // Store in Keychain for biometric unlock across sessions if biometrics or keychain sync enabled
            let allowBiometric = self.settings.keychainSyncEnabled || self.settings.biometricsEnabled
            UserDefaults.standard.set(allowBiometric, forKey: "kloak.biometricUnlockAllowed")
            if allowBiometric {
                let keyData = CryptoEngine.shared.keyToData(unwrappedVaultKey)
                _ = KeychainManager.shared.storeKey(keyData: keyData)
            } else {
                KeychainManager.shared.clearKey()
            }

            startAutoLockTimer()
            SessionMonitorService.shared.syncWithVault()
            NotificationCenter.default.post(name: .kloakVaultLockStateChanged, object: nil, userInfo: ["isUnlocked": true])
            return true
        } catch {
            self.lastError = "Failed to unlock vault: \(error.localizedDescription)"
            return false
        }
    }

    // MARK: - Unlock with Biometrics (Touch ID)

    public var hasBiometricSession: Bool {
        if isClientMode {
            return true
        }
        if sessionVaultKey != nil {
            return true
        }
        let cachedAllowed = UserDefaults.standard.object(forKey: "kloak.biometricUnlockAllowed") as? Bool
        let isAllowed = settings.keychainSyncEnabled || settings.biometricsEnabled || (cachedAllowed ?? false)
        if isAllowed {
            return KeychainManager.shared.retrieveKey() != nil
        }
        return false
    }

    public func unlockWithBiometrics() async -> Bool {
        if isClientMode {
            let res = await performHelperRpcAsync(
                method: "vault.unlockWithBiometrics",
                params: nil,
                timeoutSeconds: 60.0
            )
            if case .failure(let err) = res {
                self.lastError = err.message
                return false
            }
            return self.isUnlocked
        }
        let candidateKey: SymmetricKey? = {
            if let key = sessionVaultKey { return key }
            let cachedAllowed = UserDefaults.standard.object(forKey: "kloak.biometricUnlockAllowed") as? Bool
            let isAllowed = settings.keychainSyncEnabled || settings.biometricsEnabled || (cachedAllowed ?? true)
            if isAllowed, let data = KeychainManager.shared.retrieveKey() {
                return CryptoEngine.shared.keyFromData(data)
            }
            return nil
        }()

        guard let validKey = candidateKey else {
            self.lastError = "Enter master password once to activate Touch ID for this session."
            return false
        }
        guard FileManager.default.fileExists(atPath: Self.vaultFileURL.path) else {
            return false
        }

        return await withCheckedContinuation { continuation in
            BiometricAuth.shared.authenticate(reason: "Unlock your Kloak Vault with Touch ID") { [weak self] success, errMsg in
                Task { @MainActor [weak self] in
                    guard let self = self, success else {
                        if let err = errMsg {
                            self?.lastError = err
                        }
                        continuation.resume(returning: false)
                        return
                    }

                    let data: Data
                    do {
                        data = try self.readVaultFileData()
                    } catch {
                        self.lastError = "Cannot open vault file: \(error.localizedDescription)"
                        continuation.resume(returning: false)
                        return
                    }

                    let vaultFile: VaultFile
                    do {
                        vaultFile = try JSONDecoder().decode(VaultFile.self, from: data)
                    } catch {
                        self.lastError = "Vault file appears corrupted or invalid: \(error.localizedDescription)"
                        continuation.resume(returning: false)
                        return
                    }

                    let decryptedPayloadData: Data
                    do {
                        decryptedPayloadData = try CryptoEngine.shared.decrypt(
                            key: validKey,
                            container: vaultFile.encryptedPayload
                        )
                    } catch {
                        self.sessionVaultKey = nil
                        self.lastError = "Biometric key mismatch — unlock once with your master password to refresh Touch ID."
                        continuation.resume(returning: false)
                        return
                    }

                    let payload: VaultPayload
                    do {
                        payload = try JSONDecoder().decode(VaultPayload.self, from: decryptedPayloadData)
                    } catch {
                        self.lastError = "Vault data format error: \(error.localizedDescription)"
                        continuation.resume(returning: false)
                        return
                    }

                    var sanitizedItems: [VaultItem] = []
                    var didModify = false

                    for var item in payload.items {
                        if KeychainManager.isSystemOrDeveloperItem(
                            server: item.urls.first ?? "",
                            service: item.title,
                            account: item.username ?? "",
                            label: item.title
                        ) {
                            didModify = true
                            continue
                        }

                        let cleanedTitle = KeychainManager.cleanTitle(item.title)
                        if cleanedTitle != item.title {
                            item.title = cleanedTitle
                            didModify = true
                        }

                        if let noteText = item.notes, (
                            noteText.contains("Discovered from macOS Keychain") ||
                            noteText.contains("Import via Passwords.csv") ||
                            noteText == "Imported from Apple Passwords"
                        ) {
                            item.notes = nil
                            didModify = true
                        }

                        sanitizedItems.append(item)
                    }

                    self.vaultKey = validKey
                    self.sessionVaultKey = validKey
                    self.cachedHeader = vaultFile.header
                    self.items = sanitizedItems
                    self.folders = payload.folders
                    self.settings = payload.settings
                    self.syncIgnoredIssuesFromLoadedSettings()
                    LogoService.shared.prefetchLogos(for: sanitizedItems)
                    #if !KLOAK_HELPER
                    AccessibilityAutofillService.shared.updateHotkeyConfig(
                        keyCode: payload.settings.autofillHotkeyKeyCode,
                        modifiers: payload.settings.autofillHotkeyModifiers,
                        enabled: payload.settings.accessibilityAutofillEnabled
                    )
                    #endif
                    self.isUnlocked = true
                    self.lastError = nil

                    if didModify {
                        self.saveVault()
                    }

                    self.startAutoLockTimer()
                    SessionMonitorService.shared.syncWithVault()
                    NotificationCenter.default.post(name: .kloakVaultLockStateChanged, object: nil, userInfo: ["isUnlocked": true])
                    continuation.resume(returning: true)
                }
            }
        }
    }

    // MARK: - Lock Vault

    public func lock() {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.lock")
            return
        }
        self.vaultKey = nil
        self.isUnlocked = false
        stopAutoLockTimer()
        SessionMonitorService.shared.stopMonitoring()
        NotificationCenter.default.post(name: .kloakVaultLockStateChanged, object: nil, userInfo: ["isUnlocked": false])
    }

    // MARK: - Persistence (Save Vault)

    public func applyLanMerge(
        remoteItems: [VaultItem],
        remoteFolders: [VaultFolder],
        tombstones: [DeletedTombstone]
    ) async -> VaultMergeStats {
        guard !isClientMode, isUnlocked else {
            return VaultMergeStats(addedFromRemote: 0, updatedFromRemote: 0, keptLocal: 0, removedByTombstone: 0)
        }
        let result = VaultSyncMerge.merge(
            localItems: self.items,
            localFolders: self.folders,
            remoteItems: remoteItems,
            remoteFolders: remoteFolders,
            tombstones: tombstones
        )
        self.items = result.items
        self.folders = result.folders
        recordUserActivity()
        saveVaultSync()
        LogoService.shared.prefetchLogos(for: result.items)
        SessionMonitorService.shared.syncWithVault()
        return result.stats
    }

    private func saveVaultSync() {
        guard !isClientMode, let currentVaultKey = vaultKey else { return }
        do {
            var header = self.cachedHeader
            if header == nil && FileManager.default.fileExists(atPath: Self.vaultFileURL.path) {
                let fileData = try Data(contentsOf: Self.vaultFileURL)
                let decoded = try JSONDecoder().decode(VaultFile.self, from: fileData)
                header = decoded.header
                self.cachedHeader = header
            }
            guard let validHeader = header else { return }
            let payload = VaultPayload(
                version: 1,
                items: self.items,
                folders: self.folders,
                settings: self.settings,
                updatedAt: VaultSyncMerge.formatISODate()
            )
            let payloadData = try JSONEncoder().encode(payload)
            let encryptedPayload = try CryptoEngine.shared.encrypt(key: currentVaultKey, plaintext: payloadData)
            let vaultFile = VaultFile(header: validHeader, encryptedPayload: encryptedPayload)
            let fileData = try JSONEncoder().encode(vaultFile)
            let destinationURL = Self.vaultFileURL.resolvingSymlinksInPath()
            try fileData.write(to: destinationURL, options: .atomic)
            try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: destinationURL.path)
            ICloudSyncService.shared.pushLocalVaultToCloudIfEnabled()
        } catch {
            print("[Kloak VaultStore] Sync save error: \(error)")
        }
    }

    public func saveVault() {
        guard !isClientMode else { return }
        guard let currentVaultKey = vaultKey else { return }

        Task {
            do {
                var header = self.cachedHeader
                if header == nil && FileManager.default.fileExists(atPath: Self.vaultFileURL.path) {
                    let fileData = try Data(contentsOf: Self.vaultFileURL)
                    let decoded = try JSONDecoder().decode(VaultFile.self, from: fileData)
                    header = decoded.header
                    self.cachedHeader = header
                }

                guard let validHeader = header else { return }

                let payload = VaultPayload(
                    version: 1,
                    items: self.items,
                    folders: self.folders,
                    settings: self.settings,
                    updatedAt: ISO8601DateFormatter().string(from: Date())
                )

                let payloadData = try JSONEncoder().encode(payload)
                let encryptedPayload = try CryptoEngine.shared.encrypt(key: currentVaultKey, plaintext: payloadData)

                let vaultFile = VaultFile(header: validHeader, encryptedPayload: encryptedPayload)
                let fileData = try JSONEncoder().encode(vaultFile)

                // Resolve symbolic links so writing to a symlinked vault file (e.g. iCloud Drive)
                // atomically updates the target file instead of replacing the symlink.
                let destinationURL = Self.vaultFileURL.resolvingSymlinksInPath()
                try fileData.write(to: destinationURL, options: .atomic)
                try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: destinationURL.path)
                ICloudSyncService.shared.pushLocalVaultToCloudIfEnabled()
            } catch {
                print("[Kloak VaultStore] Error saving vault: \(error)")
            }
        }
    }

    // MARK: - Reload from Disk on Remote Sync
    @discardableResult
    public func reloadFromDiskIfUnlocked() async -> Bool {
        if isClientMode {
            let res = await performHelperRpcAsync(method: "vault.reloadFromDisk", timeoutSeconds: 8.0)
            if case .success(let val) = res {
                return val.dictionaryValue?["success"]?.boolValue ?? true
            }
            return false
        }
        guard isUnlocked, let currentVaultKey = vaultKey else { return false }
        let targetURL = Self.vaultFileURL.resolvingSymlinksInPath()
        guard FileManager.default.fileExists(atPath: targetURL.path) else { return false }

        do {
            let data = try readVaultFileData()
            let vaultFile = try JSONDecoder().decode(VaultFile.self, from: data)

            guard let decryptedData = try? CryptoEngine.shared.decrypt(key: currentVaultKey, container: vaultFile.encryptedPayload) else {
                return false
            }

            let payload = try JSONDecoder().decode(VaultPayload.self, from: decryptedData)
            self.cachedHeader = vaultFile.header
            self.items = payload.items
            self.folders = payload.folders
            self.settings = payload.settings
            self.syncIgnoredIssuesFromLoadedSettings()
            LogoService.shared.prefetchLogos(for: payload.items)
            SessionMonitorService.shared.syncWithVault()
            return true
        } catch {
            return false
        }
    }

    // MARK: - CRUD Helpers

    public func saveItem(_ item: VaultItem) {
        if isClientMode {
            if let encoded = AnyCodableValue.encodeValue(item) {
                _ = performHelperRpcSync(method: "vault.saveItem", params: ["item": encoded])
            }
            return
        }
        var cleaned = item
        cleaned.title = KeychainManager.cleanTitle(item.title)
        if let idx = items.firstIndex(where: { $0.id == cleaned.id }) {
            items[idx] = cleaned
        } else {
            items.append(cleaned)
        }
        recordUserActivity()
        saveVault()
        LogoService.shared.prefetchLogos(for: [cleaned])
        SessionMonitorService.shared.syncWithVault()
    }

    public func deleteItem(id: String, permanent: Bool = false) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.deleteItem", params: ["id": .string(id), "permanent": .bool(permanent)])
            return
        }
        if let idx = items.firstIndex(where: { $0.id == id }) {
            if permanent || items[idx].trashed {
                items.remove(at: idx)
            } else {
                items[idx].trashed = true
                items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
            }
            recordUserActivity()
            saveVault()
        }
    }

    public func moveToTrash(id: String) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.moveToTrash", params: ["id": .string(id)])
            return
        }
        if let idx = items.firstIndex(where: { $0.id == id }) {
            items[idx].trashed = true
            items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
            recordUserActivity()
            saveVault()
        }
    }

    public func restoreItem(id: String) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.restoreItem", params: ["id": .string(id)])
            return
        }
        if let idx = items.firstIndex(where: { $0.id == id }) {
            items[idx].trashed = false
            items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
            recordUserActivity()
            saveVault()
        }
    }

    public func emptyTrash() {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.emptyTrash")
            return
        }
        let nowIso = VaultSyncMerge.formatISODate()
        let trashedTombstones = items.filter { $0.trashed }.map { DeletedTombstone(id: $0.id, kind: .item, deletedAt: nowIso) }
        LanSyncService.shared.recordTombstones(trashedTombstones)
        items.removeAll { $0.trashed }
        recordUserActivity()
        saveVault()
        SessionMonitorService.shared.syncWithVault()
    }

    public func deletePermanently(id: String) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.deletePermanently", params: ["id": .string(id)])
            return
        }
        LanSyncService.shared.recordTombstones([DeletedTombstone(id: id, kind: .item, deletedAt: VaultSyncMerge.formatISODate())])
        items.removeAll { $0.id == id }
        recordUserActivity()
        saveVault()
        SessionMonitorService.shared.syncWithVault()
    }

    public func createFolder(name: String) -> VaultFolder {
        if isClientMode {
            let res = performHelperRpcSync(method: "vault.createFolder", params: ["name": .string(name)])
            if case .success(let val) = res, let folder = val.decodeValue(VaultFolder.self) {
                return folder
            }
            return VaultFolder(id: UUID().uuidString, name: name)
        }
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return VaultFolder(id: UUID().uuidString, name: "") }
        let id = "f_" + UUID().uuidString.prefix(8).lowercased()
        let newFolder = VaultFolder(id: id, name: trimmed)
        self.folders.append(newFolder)
        recordUserActivity()
        saveVault()
        return newFolder
    }

    public func deleteFolder(id: String) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.deleteFolder", params: ["id": .string(id)])
            return
        }
        self.folders.removeAll { $0.id == id }
        recordUserActivity()
        saveVault()
        SessionMonitorService.shared.syncWithVault()
    }

    public func updateSettings(_ newSettings: VaultSettings) {
        if isClientMode {
            self.settings = newSettings
            if let encoded = AnyCodableValue.encodeValue(newSettings) {
                _ = performHelperRpcSync(method: "vault.updateSettings", params: ["settings": encoded])
            }
            return
        }
        self.settings = newSettings
        #if !KLOAK_HELPER
        AccessibilityAutofillService.shared.updateHotkeyConfig(
            keyCode: newSettings.autofillHotkeyKeyCode,
            modifiers: newSettings.autofillHotkeyModifiers,
            enabled: newSettings.accessibilityAutofillEnabled
        )
        #endif
        let allowBiometric = newSettings.biometricsEnabled || newSettings.keychainSyncEnabled
        UserDefaults.standard.set(allowBiometric, forKey: "kloak.biometricUnlockAllowed")
        if allowBiometric {
            if let key = vaultKey {
                _ = KeychainManager.shared.storeKey(keyData: CryptoEngine.shared.keyToData(key))
            }
        } else {
            KeychainManager.shared.clearKey()
        }
        recordUserActivity()
        saveVault()
        SessionMonitorService.shared.syncWithVault()
    }

    public func bulkImport(_ importedItems: [VaultItem]) -> (Int, [String]) {
        if isClientMode {
            let encoded = AnyCodableValue.encodeValue(importedItems) ?? .array([])
            let res = performHelperRpcSync(method: "vault.bulkImport", params: ["items": encoded], timeoutSeconds: 15.0)
            if case .success(let val) = res, let d = val.dictionaryValue {
                let count = d["processed"]?.intValue ?? 0
                let descriptions = d["descriptions"]?.arrayValue?.compactMap { $0.stringValue } ?? []
                return (count, descriptions)
            }
            return (0, [])
        }
        var cleanedItems: [VaultItem] = []
        for var item in importedItems {
            if KeychainManager.isSystemOrDeveloperItem(
                server: item.urls.first ?? "",
                service: item.title,
                account: item.username ?? "",
                label: item.title
            ) {
                continue
            }
            item.title = KeychainManager.cleanTitle(item.title)
            if let noteText = item.notes, (
                noteText.contains("Discovered from macOS Keychain") ||
                noteText.contains("Import via Passwords.csv") ||
                noteText == "Imported from Apple Passwords"
            ) {
                item.notes = nil
            }
            cleanedItems.append(item)
        }

        // Consolidate cross-type items inside the imported batch (e.g. GitHub + github recovery code)
        let consolidation = SmartCredentialUnderstander.shared.consolidateIncomingBatch(cleanedItems) { primaryId, cluster in
            CredentialCombinerService.shared.generatePreview(primaryId: primaryId, items: cluster) ?? cluster[0]
        }

        var addedCount = 0
        var descriptions: [String] = consolidation.combinedDescriptions

        for item in consolidation.items {
            if items.contains(where: { !$0.trashed && $0.title == item.title && $0.username == item.username }) {
                continue
            }

            if SmartCredentialUnderstander.shared.findRedundantDuplicateTarget(for: item, in: items) != nil {
                continue
            }

            if let match = SmartCredentialUnderstander.shared.findBestExistingMatch(for: item, in: items),
               let idx = items.firstIndex(where: { $0.id == match.item.id }),
               var combined = CredentialCombinerService.shared.generatePreview(
                   primaryId: match.item.id,
                   items: [match.item, item],
                   customTitle: BrandTitleService.cleanTitle(match.item.title, url: match.item.urls.first)
               ) {
                combined.updatedAt = ISO8601DateFormatter().string(from: Date())
                items[idx] = combined
                addedCount += 1
                descriptions.append("Combined '\(item.title)' into '\(combined.title)'")
            } else {
                items.append(item)
                addedCount += 1
            }
        }

        recordUserActivity()
        saveVault()
        LogoService.shared.prefetchLogos(for: self.items)
        return (addedCount, descriptions)
    }

    public func toggleRecoveryCodeUsed(itemId: String, index: Int) {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.toggleRecoveryCodeUsed", params: ["itemId": .string(itemId), "index": .int(index)])
            return
        }
        guard let idx = items.firstIndex(where: { $0.id == itemId }) else { return }
        var item = items[idx]
        if item.usedRecoveryCodes.contains(index) {
            item.usedRecoveryCodes.removeAll { $0 == index }
        } else {
            item.usedRecoveryCodes.append(index)
        }
        items[idx] = item
        saveVault()
    }

    // MARK: - Title Sanitization & Brand Canonicalization

    public func sanitizeAllItemTitles() {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.sanitizeAllItemTitles")
            return
        }
        var didModify = false
        for i in 0..<self.items.count {
            let clean = BrandTitleService.cleanTitle(self.items[i].title, url: self.items[i].urls.first)
            if clean != self.items[i].title {
                self.items[i].title = clean
                self.items[i].updatedAt = ISO8601DateFormatter().string(from: Date())
                didModify = true
            }
            if self.items[i].isRecoveryCode {
                if !self.items[i].tags.contains("Recovery Codes") {
                    self.items[i].tags.append("Recovery Codes")
                    didModify = true
                }
                if !self.items[i].tags.contains("2FA") {
                    self.items[i].tags.append("2FA")
                    didModify = true
                }
            }
        }
        if didModify {
            recordUserActivity()
            saveVault()
        }
    }

    // MARK: - Duplicate Management & Resolution

    public func mergeDuplicateGroup(_ group: DuplicateAccountGroup) {
        if isClientMode {
            if let encoded = AnyCodableValue.encodeValue(group) {
                _ = performHelperRpcSync(method: "vault.mergeDuplicateGroup", params: ["group": encoded])
            }
            return
        }
        let (merged, trashedIds) = DuplicateDetectorService.shared.smartMerge(items: group.items)
        
        if let idx = items.firstIndex(where: { $0.id == merged.id }) {
            items[idx] = merged
        } else {
            items.append(merged)
        }

        let now = ISO8601DateFormatter().string(from: Date())
        for id in trashedIds {
            if let idx = items.firstIndex(where: { $0.id == id }) {
                items[idx].trashed = true
                items[idx].updatedAt = now
            }
        }

        recordUserActivity()
        saveVault()
        SessionMonitorService.shared.syncWithVault()
    }

    @discardableResult
    public func autoMergeAllIdenticalDuplicates() -> Int {
        let groups = DuplicateDetectorService.shared.findDuplicateAccounts(in: items)
        let exactGroups = groups.filter { $0.isExactMatch }
        guard !exactGroups.isEmpty else { return 0 }

        for group in exactGroups {
            mergeDuplicateGroup(group)
        }

        return exactGroups.count
    }

    public func combineCredentialGroup(_ group: CombinableCredentialGroup) {
        _ = CredentialCombinerService.shared.combine(group: group, in: &items)
        recordUserActivity()
        saveVault()
        SessionMonitorService.shared.syncWithVault()
    }

    @discardableResult
    public func combineSelectedCredentials(primaryId: String, items: [VaultItem], customTitle: String? = nil, archiveOthersToTrash: Bool = true) -> VaultItem {
        if isClientMode {
            var params: [String: AnyCodableValue] = [
                "primaryId": .string(primaryId),
                "items": AnyCodableValue.encodeValue(items) ?? .array([]),
                "archiveOthersToTrash": .bool(archiveOthersToTrash)
            ]
            if let ct = customTitle { params["customTitle"] = .string(ct) }
            let res = performHelperRpcSync(method: "vault.combineSelectedCredentials", params: params)
            if case .success(let val) = res, let combined = val.decodeValue(VaultItem.self) {
                return combined
            }
            return items.first(where: { $0.id == primaryId }) ?? VaultItem(title: customTitle ?? "Credential")
        }
        let result = CredentialCombinerService.shared.combineSelectedItems(
            primaryId: primaryId,
            items: items,
            customTitle: customTitle,
            archiveOthersToTrash: archiveOthersToTrash,
            in: &self.items
        )
        recordUserActivity()
        saveVault()
        return result
    }

    @discardableResult
    public func combineAllCredentialGroups() -> Int {
        if isClientMode {
            let res = performHelperRpcSync(method: "vault.combineAllCredentialGroups")
            if case .success(let val) = res {
                return val.dictionaryValue?["combinedCount"]?.intValue ?? 0
            }
            return 0
        }
        let groups = CredentialCombinerService.shared.findCombinableGroups(in: items)
        guard !groups.isEmpty else { return 0 }
        let count = CredentialCombinerService.shared.combineAll(groups: groups, in: &items)
        recordUserActivity()
        saveVault()
        return count
    }

    @discardableResult
    public func bulkImportWithResolution(toAdd: [VaultItem], toUpdate: [VaultItem]) -> Int {
        if isClientMode {
            let params: [String: AnyCodableValue] = [
                "toAdd": AnyCodableValue.encodeValue(toAdd) ?? .array([]),
                "toUpdate": AnyCodableValue.encodeValue(toUpdate) ?? .array([])
            ]
            let res = performHelperRpcSync(method: "vault.bulkImportWithResolution", params: params, timeoutSeconds: 15.0)
            if case .success(let val) = res {
                return val.dictionaryValue?["added"]?.intValue ?? 0
            }
            return 0
        }
        var modifiedCount = 0

        for updatedItem in toUpdate {
            if let idx = items.firstIndex(where: { $0.id == updatedItem.id }) {
                items[idx] = updatedItem
                modifiedCount += 1
            }
        }

        for var newItem in toAdd {
            newItem.title = KeychainManager.cleanTitle(newItem.title)
            items.append(newItem)
            modifiedCount += 1
        }

        recordUserActivity()
        saveVault()
        return modifiedCount
    }

    // MARK: - Master Password Change

    public func changeMasterPassword(oldPassword: String, newPassword: String) async -> Bool {
        if isClientMode {
            let res = await performHelperRpcAsync(
                method: "vault.changeMasterPassword",
                params: ["oldPassword": .string(oldPassword), "newPassword": .string(newPassword)],
                timeoutSeconds: 20.0
            )
            if case .failure(let err) = res {
                self.lastError = err.message
                return false
            }
            return true
        }
        guard !newPassword.isEmpty else { return false }
        guard let currentVaultKey = vaultKey else { return false }

        do {
            let data = try readVaultFileData()
            let vaultFile = try JSONDecoder().decode(VaultFile.self, from: data)
            let header = vaultFile.header

            // Verify old password
            let oldUnlockKey = CryptoEngine.shared.deriveKey(
                password: oldPassword,
                saltHex: header.kdf.salt,
                iterations: header.kdf.iterations
            )
            guard let _ = try? CryptoEngine.shared.decrypt(key: oldUnlockKey, container: header.wrappedVaultKey) else {
                return false
            }

            // Generate new salt and new unlock key for new password
            let newSaltHex = CryptoEngine.shared.generateSalt(byteCount: 16)
            let newUnlockKey = await Task.detached(priority: .userInitiated) {
                CryptoEngine.shared.deriveKey(password: newPassword, saltHex: newSaltHex, iterations: 600_000)
            }.value

            let vaultKeyData = CryptoEngine.shared.keyToData(currentVaultKey)
            let newWrappedVaultKey = try CryptoEngine.shared.encrypt(key: newUnlockKey, plaintext: vaultKeyData)

            let newHeader = VaultHeader(
                kloakVersion: "1.0",
                formatVersion: 1,
                kdf: KdfParams(algorithm: "pbkdf2-sha256", iterations: 600_000, salt: newSaltHex),
                wrappedVaultKey: newWrappedVaultKey,
                createdAt: header.createdAt
            )

            self.cachedHeader = newHeader
            saveVault()
            return true
        } catch {
            return false
        }
    }

    // MARK: - Export

    public func exportVault(format: String, password: String?) -> String {
        if isClientMode {
            var params: [String: AnyCodableValue] = ["format": .string(format)]
            if let pw = password { params["password"] = .string(pw) }
            let res = performHelperRpcSync(method: "vault.export", params: params)
            if case .success(let val) = res {
                return val.dictionaryValue?["data"]?.stringValue ?? ""
            }
            return ""
        }
        let exportableItems = items.filter { !$0.trashed }

        if format == "csv" {
            var csv = "Title,Username,Password,URL,TOTP,Notes,Tags\n"
            for item in exportableItems {
                let title = escapeCSV(item.title)
                let user = escapeCSV(item.username ?? "")
                let pass = escapeCSV(item.password ?? "")
                let url = escapeCSV(item.urls.first ?? "")
                let totp = escapeCSV(item.totpSecret ?? "")
                let notes = escapeCSV(item.notes ?? "")
                let tags = escapeCSV(item.tags.joined(separator: ";"))
                csv += "\(title),\(user),\(pass),\(url),\(totp),\(notes),\(tags)\n"
            }
            return csv
        } else {
            // JSON format
            let payload = VaultPayload(
                version: 1,
                items: exportableItems,
                folders: self.folders,
                settings: self.settings,
                updatedAt: ISO8601DateFormatter().string(from: Date())
            )
            if let data = try? JSONEncoder().encode(payload), let str = String(data: data, encoding: .utf8) {
                return str
            }
            return "{}"
        }
    }

    private func escapeCSV(_ value: String) -> String {
        if value.contains(",") || value.contains("\"") || value.contains("\n") {
            return "\"\(value.replacingOccurrences(of: "\"", with: "\"\""))\""
        }
        return value
    }

    // MARK: - Auto-Lock Timer

    public func recordUserActivity() {
        guard isUnlocked else { return }
        self.lastActivityTime = Date()
        if isClientMode && Date().timeIntervalSince(lastTouchSentAt) >= 5.0 {
            lastTouchSentAt = Date()
            Task.detached {
                _ = await HelperClient.shared.callAsync(method: "vault.touchActivity", timeoutSeconds: 2.0)
            }
        }
    }

    private func startAutoLockTimer() {
        guard !isClientMode else { return }
        stopAutoLockTimer()
        self.lastActivityTime = Date()

        autoLockTimer = Timer.scheduledTimer(withTimeInterval: 15.0, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self = self, self.isUnlocked else { return }
                let autoLockMinutes = self.settings.autoLockMinutes
                guard autoLockMinutes > 0 else { return }

                let elapsedSeconds = Date().timeIntervalSince(self.lastActivityTime)
                if elapsedSeconds >= Double(autoLockMinutes * 60) {
                    print("[Kloak] Auto-locking vault due to inactivity (\(autoLockMinutes)m)")
                    self.lock()
                }
            }
        }
    }

    internal func stopAutoLockTimerPublic() {
        stopAutoLockTimer()
    }

    private func stopAutoLockTimer() {
        autoLockTimer?.invalidate()
        autoLockTimer = nil
    }

    // MARK: - Default Seed Items

    public static let defaultSeedItems: [VaultItem] = []

    // MARK: - Vault Reset / Delete

    public func resetVault() {
        if isClientMode {
            _ = performHelperRpcSync(method: "vault.reset")
            return
        }
        stopAutoLockTimer()
        SessionMonitorService.shared.stopMonitoring()
        self.isUnlocked = false
        self.hasVault = false
        self.items = []
        self.folders = []
        self.settings = .default
        self.vaultKey = nil
        self.sessionVaultKey = nil
        self.cachedHeader = nil
        self.lastError = nil

        try? FileManager.default.removeItem(at: Self.vaultFileURL)
        try? FileManager.default.removeItem(at: Self.vaultDirectoryURL)
        KeychainManager.shared.clearKey()
        UserDefaults.standard.removeObject(forKey: "kloak.biometricUnlockAllowed")
        checkVaultExistence()
    }
}
