/**
 * Kloak — ICloudSyncService
 * Manages zero-knowledge vault synchronization across multiple devices via iCloud Drive.
 *
 * Vault files are encrypted before write (`VaultFile` AES-256-GCM envelope).
 * Authoritative reads/writes use `~/.kloak/vault.kloak` locally while iCloud Drive is kept
 * synchronized via NSFileCoordinator so headless helpers never fail on TCC/macl cloud symlinks.
 */

import Foundation
import Combine
import SwiftUI

public enum ICloudSyncStatus: Equatable {
    case disabled
    case synced(Date)
    case syncing
    case error(String)
}

private struct ICloudSyncConfig: Codable {
    var enabled: Bool
    var updatedAt: String
}

@MainActor
public final class ICloudSyncService: ObservableObject {
    public static let shared = ICloudSyncService()

    @Published public var isSyncEnabled: Bool {
        didSet {
            UserDefaults.standard.set(isSyncEnabled, forKey: "kloak.iCloudSyncEnabled")
            Self.writeSharedSyncConfig(enabled: isSyncEnabled)
        }
    }
    @Published public var status: ICloudSyncStatus = .disabled
    @Published public var lastSyncDate: Date? = nil
    @Published public var isAvailable: Bool = false

    private var fileMonitorSource: DispatchSourceFileSystemObject?
    private var fileMonitorFD: CInt = -1

    public var iCloudDirectoryURL: URL? {
        let home = FileManager.default.homeDirectoryForCurrentUser
        let cloudDocs = home.appendingPathComponent("Library/Mobile Documents/com~apple~CloudDocs", isDirectory: true)
        if FileManager.default.fileExists(atPath: cloudDocs.path) {
            return cloudDocs.appendingPathComponent("Kloak", isDirectory: true)
        }
        return nil
    }

    public var iCloudVaultFileURL: URL? {
        return iCloudDirectoryURL?.appendingPathComponent("vault.kloak", isDirectory: false)
    }

    public var localVaultFileURL: URL {
        let home = FileManager.default.homeDirectoryForCurrentUser
        return home.appendingPathComponent(".kloak/vault.kloak", isDirectory: false)
    }

    public var backupsDirectoryURL: URL {
        let home = FileManager.default.homeDirectoryForCurrentUser
        return home.appendingPathComponent(".kloak/backups", isDirectory: true)
    }

    nonisolated private static var syncConfigFileURL: URL {
        let home = FileManager.default.homeDirectoryForCurrentUser
        return home.appendingPathComponent(".kloak/icloud-sync.json", isDirectory: false)
    }

    nonisolated private static func readSharedSyncConfig() -> Bool? {
        guard let data = try? Data(contentsOf: syncConfigFileURL),
              let cfg = try? JSONDecoder().decode(ICloudSyncConfig.self, from: data) else {
            return nil
        }
        return cfg.enabled
    }

    nonisolated private static func writeSharedSyncConfig(enabled: Bool) {
        let dir = syncConfigFileURL.deletingLastPathComponent()
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        let cfg = ICloudSyncConfig(
            enabled: enabled,
            updatedAt: ISO8601DateFormatter().string(from: Date())
        )
        if let data = try? JSONEncoder().encode(cfg) {
            try? data.write(to: syncConfigFileURL, options: .atomic)
        }
    }

    private init() {
        let home = FileManager.default.homeDirectoryForCurrentUser
        let cloudDocs = home.appendingPathComponent("Library/Mobile Documents/com~apple~CloudDocs", isDirectory: true)
        self.isAvailable = FileManager.default.fileExists(atPath: cloudDocs.path)

        let configStored = Self.readSharedSyncConfig()
        let defaultsStored = UserDefaults.standard.bool(forKey: "kloak.iCloudSyncEnabled")
        let isCloudSymlink: Bool = {
            let localPath = home.appendingPathComponent(".kloak/vault.kloak").path
            guard let attrs = try? FileManager.default.attributesOfItem(atPath: localPath),
                  (attrs[.type] as? FileAttributeType) == .typeSymbolicLink,
                  let dest = try? FileManager.default.destinationOfSymbolicLink(atPath: localPath) else {
                return false
            }
            return dest.contains("com~apple~CloudDocs")
        }()

        let effectiveStored = configStored ?? (defaultsStored || isCloudSymlink)
        self.isSyncEnabled = effectiveStored
        if configStored == nil && effectiveStored {
            Self.writeSharedSyncConfig(enabled: true)
        }

        _ = ensureLocalRegularVaultFile()

        if effectiveStored && isAvailable {
            self.status = .synced(Date())
            startObserving()
        } else {
            self.status = .disabled
        }
    }

    public func checkAvailability() {
        let home = FileManager.default.homeDirectoryForCurrentUser
        let cloudDocs = home.appendingPathComponent("Library/Mobile Documents/com~apple~CloudDocs", isDirectory: true)
        self.isAvailable = FileManager.default.fileExists(atPath: cloudDocs.path)
    }

    // MARK: - Coordinated Cloud File I/O

    nonisolated public static func coordinatedReadData(from url: URL) throws -> Data {
        var coordinatorError: NSError?
        var readResult: Result<Data, Error>?
        let coordinator = NSFileCoordinator(filePresenter: nil)
        coordinator.coordinate(readingItemAt: url, options: .withoutChanges, error: &coordinatorError) { actualURL in
            do {
                readResult = .success(try Data(contentsOf: actualURL))
            } catch {
                readResult = .failure(error)
            }
        }
        if let coordErr = coordinatorError {
            throw coordErr
        }
        switch readResult {
        case .success(let data):
            return data
        case .failure(let err):
            throw err
        case nil:
            return try Data(contentsOf: url)
        }
    }

    nonisolated public static func coordinatedWriteData(_ data: Data, to url: URL) throws {
        var coordinatorError: NSError?
        var writeError: Error?
        let coordinator = NSFileCoordinator(filePresenter: nil)
        coordinator.coordinate(writingItemAt: url, options: .forReplacing, error: &coordinatorError) { actualURL in
            do {
                try data.write(to: actualURL, options: .atomic)
            } catch {
                writeError = error
            }
        }
        if let coordErr = coordinatorError {
            throw coordErr
        }
        if let err = writeError {
            throw err
        }
    }

    private func isValidVaultBlob(_ data: Data) -> Bool {
        guard !data.isEmpty else { return false }
        return (try? JSONDecoder().decode(VaultFile.self, from: data)) != nil
    }

    /// Migrates any legacy `~/.kloak/vault.kloak -> iCloud Drive` symlink to a real local file
    /// so headless `LaunchAgent` processes (`KloakHelper`) never suffer macOS TCC/macl errors.
    @discardableResult
    public func ensureLocalRegularVaultFile() -> Bool {
        let fm = FileManager.default
        let localPath = localVaultFileURL.path
        guard let attrs = try? fm.attributesOfItem(atPath: localPath),
              (attrs[.type] as? FileAttributeType) == .typeSymbolicLink else {
            return false
        }

        let resolvedURL = localVaultFileURL.resolvingSymlinksInPath()
        let data: Data
        if let direct = try? Data(contentsOf: resolvedURL), isValidVaultBlob(direct) {
            data = direct
        } else if let coordinated = try? Self.coordinatedReadData(from: resolvedURL), isValidVaultBlob(coordinated) {
            data = coordinated
        } else {
            return false
        }

        createBackup(sourceData: data)

        do {
            try fm.removeItem(at: localVaultFileURL)
            try data.write(to: localVaultFileURL, options: .atomic)
            try? fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: localPath)
            self.isSyncEnabled = true
            self.lastSyncDate = Date()
            self.status = .synced(Date())
            startObserving()
            return true
        } catch {
            print("[Kloak iCloud] Symlink migration failed: \(error)")
            return false
        }
    }

    /// Mirrors `~/.kloak/vault.kloak` to iCloud Drive if enabled. Failures are non-fatal to local storage.
    public func pushLocalVaultToCloudIfEnabled() {
        checkAvailability()
        guard isSyncEnabled, isAvailable,
              let cloudDir = iCloudDirectoryURL,
              let cloudFile = iCloudVaultFileURL else { return }

        let fm = FileManager.default
        let localTarget = localVaultFileURL.resolvingSymlinksInPath()
        guard let localData = try? Data(contentsOf: localTarget), isValidVaultBlob(localData) else { return }

        if fm.fileExists(atPath: cloudFile.path),
           let existingCloudData = try? Self.coordinatedReadData(from: cloudFile),
           existingCloudData == localData {
            self.lastSyncDate = Date()
            self.status = .synced(Date())
            return
        }

        do {
            try fm.createDirectory(at: cloudDir, withIntermediateDirectories: true)
            try Self.coordinatedWriteData(localData, to: cloudFile)
            self.lastSyncDate = Date()
            self.status = .synced(Date())
        } catch {
            self.status = .error("Open Kloak app to complete iCloud Drive sync")
            print("[Kloak iCloud] Push mirror skipped: \(error.localizedDescription)")
        }
    }

    /// Pulls a newer valid vault from iCloud Drive to `~/.kloak/vault.kloak` when accessible.
    @discardableResult
    public func pullCloudVaultToLocalIfNewer() -> Bool {
        checkAvailability()
        guard isSyncEnabled, isAvailable, let cloudFile = iCloudVaultFileURL else { return false }

        let fm = FileManager.default
        if !fm.fileExists(atPath: cloudFile.path) {
            if let dir = iCloudDirectoryURL,
               fm.fileExists(atPath: dir.appendingPathComponent(".vault.kloak.icloud").path) {
                try? fm.startDownloadingUbiquitousItem(at: cloudFile)
            }
            return false
        }

        guard let cloudData = try? Self.coordinatedReadData(from: cloudFile), isValidVaultBlob(cloudData) else {
            return false
        }

        let localPath = localVaultFileURL.path
        if let attrs = try? fm.attributesOfItem(atPath: localPath),
           (attrs[.type] as? FileAttributeType) == .typeSymbolicLink {
            if ensureLocalRegularVaultFile() {
                return true
            }
        }

        let localData = try? Data(contentsOf: localVaultFileURL)
        if localData == cloudData {
            return false
        }

        if let localData = localData, isValidVaultBlob(localData) {
            let localMod = (try? fm.attributesOfItem(atPath: localPath)[.modificationDate] as? Date) ?? Date.distantPast
            let cloudMod = (try? fm.attributesOfItem(atPath: cloudFile.path)[.modificationDate] as? Date) ?? Date.distantPast
            guard cloudMod.timeIntervalSince(localMod) > 1.0 else {
                return false
            }
            createBackup(sourceData: localData)
        }

        do {
            let localDir = localVaultFileURL.deletingLastPathComponent()
            try fm.createDirectory(at: localDir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
            if let attrs = try? fm.attributesOfItem(atPath: localPath),
               (attrs[.type] as? FileAttributeType) == .typeSymbolicLink {
                try? fm.removeItem(at: localVaultFileURL)
            }
            try cloudData.write(to: localVaultFileURL, options: .atomic)
            try? fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: localPath)
            self.lastSyncDate = Date()
            self.status = .synced(Date())
            NotificationCenter.default.post(name: NSNotification.Name("KloakVaultRemoteChangeNotification"), object: nil)
            return true
        } catch {
            print("[Kloak iCloud] Pull mirror failed: \(error.localizedDescription)")
            return false
        }
    }

    // MARK: - Auto-Discovery for Other Devices
    public var hasCloudVaultAvailable: Bool {
        guard let cloudFile = iCloudVaultFileURL else { return false }
        let fm = FileManager.default
        if fm.fileExists(atPath: cloudFile.path) {
            return true
        }
        // Check for iCloud dataless placeholder (.vault.kloak.icloud)
        if let dir = iCloudDirectoryURL {
            let placeholder = dir.appendingPathComponent(".vault.kloak.icloud")
            if fm.fileExists(atPath: placeholder.path) {
                // Request download from iCloud
                try? fm.startDownloadingUbiquitousItem(at: cloudFile)
                return true
            }
        }
        return false
    }

    @discardableResult
    public func connectToExistingCloudVault() -> Bool {
        guard let cloudFile = iCloudVaultFileURL, let cloudDir = iCloudDirectoryURL else { return false }
        let fm = FileManager.default

        if !fm.fileExists(atPath: cloudFile.path) {
            let placeholder = cloudDir.appendingPathComponent(".vault.kloak.icloud")
            if fm.fileExists(atPath: placeholder.path) {
                try? fm.startDownloadingUbiquitousItem(at: cloudFile)
            }
        }

        let localDir = localVaultFileURL.deletingLastPathComponent()
        try? fm.createDirectory(at: localDir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])

        guard let cloudData = try? Self.coordinatedReadData(from: cloudFile), isValidVaultBlob(cloudData) else {
            return false
        }

        if fm.fileExists(atPath: localVaultFileURL.path) {
            createBackup()
            try? fm.removeItem(at: localVaultFileURL)
        }

        do {
            try cloudData.write(to: localVaultFileURL, options: .atomic)
            try? fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: localVaultFileURL.path)
        } catch {
            return false
        }

        self.isSyncEnabled = true
        self.lastSyncDate = Date()
        self.status = .synced(Date())
        startObserving()
        return true
    }

    public func enableSync() throws {
        guard let cloudDir = iCloudDirectoryURL, let cloudFile = iCloudVaultFileURL else {
            throw NSError(domain: "KloakSync", code: 1, userInfo: [NSLocalizedDescriptionKey: "iCloud Drive is not available or enabled on this Mac."])
        }

        self.status = .syncing

        // 1. Ensure Kloak directory exists in iCloud Drive
        try FileManager.default.createDirectory(at: cloudDir, withIntermediateDirectories: true)

        // 2. Materialize any legacy symlink into a real local file and snapshot backup
        _ = ensureLocalRegularVaultFile()
        createBackup()

        let fm = FileManager.default
        let localExists = fm.fileExists(atPath: localVaultFileURL.path)
        let cloudExists = fm.fileExists(atPath: cloudFile.path)

        if localExists && !cloudExists {
            let localData = try Data(contentsOf: localVaultFileURL)
            try Self.coordinatedWriteData(localData, to: cloudFile)
        } else if !localExists && cloudExists {
            let cloudData = try Self.coordinatedReadData(from: cloudFile)
            try fm.createDirectory(at: localVaultFileURL.deletingLastPathComponent(), withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
            try cloudData.write(to: localVaultFileURL, options: .atomic)
            try? fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: localVaultFileURL.path)
        }

        self.isSyncEnabled = true
        self.lastSyncDate = Date()
        self.status = .synced(Date())
        startObserving()

        // If both exist, reconcile newest
        if localExists && cloudExists {
            if !pullCloudVaultToLocalIfNewer() {
                pushLocalVaultToCloudIfEnabled()
            }
        }
    }

    public func disableSync() throws {
        self.status = .syncing
        stopObserving()
        _ = ensureLocalRegularVaultFile()

        let fm = FileManager.default
        if !fm.fileExists(atPath: localVaultFileURL.path),
           let cloudFile = iCloudVaultFileURL,
           fm.fileExists(atPath: cloudFile.path),
           let cloudData = try? Self.coordinatedReadData(from: cloudFile) {
            createBackup(sourceData: cloudData)
            try cloudData.write(to: localVaultFileURL, options: .atomic)
            try? fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: localVaultFileURL.path)
        }

        self.isSyncEnabled = false
        self.status = .disabled
    }

    public func forceSync() async -> Bool {
        guard isSyncEnabled, let cloudFile = iCloudVaultFileURL else { return false }
        self.status = .syncing
        checkAvailability()

        _ = ensureLocalRegularVaultFile()
        if !pullCloudVaultToLocalIfNewer() {
            pushLocalVaultToCloudIfEnabled()
        }

        if let attrs = try? FileManager.default.attributesOfItem(atPath: cloudFile.path),
           let modDate = attrs[.modificationDate] as? Date {
            self.lastSyncDate = modDate
            if case .error = self.status {
                return false
            }
            self.status = .synced(modDate)
            return true
        }

        self.status = .synced(Date())
        return true
    }

    private func createBackup(sourceData: Data? = nil) {
        let fm = FileManager.default
        try? fm.createDirectory(at: backupsDirectoryURL, withIntermediateDirectories: true)
        let timestamp = ISO8601DateFormatter().string(from: Date()).replacingOccurrences(of: ":", with: "-")
        let backupFile = backupsDirectoryURL.appendingPathComponent("vault-backup-\(timestamp).kloak")
        if let data = sourceData {
            try? data.write(to: backupFile, options: .atomic)
        } else if fm.fileExists(atPath: localVaultFileURL.path) {
            let resolved = localVaultFileURL.resolvingSymlinksInPath()
            if let data = try? Data(contentsOf: resolved) {
                try? data.write(to: backupFile, options: .atomic)
            }
        }
    }

    public func revealInFinder() {
        if let dir = iCloudDirectoryURL {
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            NSWorkspace.shared.open(dir)
        }
    }

    // MARK: - File Monitoring for Remote Sync
    private func startObserving() {
        guard let targetURL = iCloudVaultFileURL, FileManager.default.fileExists(atPath: targetURL.path) else { return }
        stopObserving()

        let fd = open(targetURL.path, O_EVTONLY)
        guard fd >= 0 else { return }
        self.fileMonitorFD = fd

        let source = DispatchSource.makeFileSystemObjectSource(
            fileDescriptor: fd,
            eventMask: [.write, .extend, .attrib],
            queue: DispatchQueue.main
        )

        source.setEventHandler { [weak self] in
            guard let self = self else { return }
            self.handleRemoteChangeDetected()
        }

        source.setCancelHandler {
            close(fd)
        }

        self.fileMonitorSource = source
        source.resume()
    }

    private func stopObserving() {
        fileMonitorSource?.cancel()
        fileMonitorSource = nil
        fileMonitorFD = -1
    }

    private func handleRemoteChangeDetected() {
        _ = pullCloudVaultToLocalIfNewer()
        self.lastSyncDate = Date()
        self.status = .synced(Date())
        NotificationCenter.default.post(name: NSNotification.Name("KloakVaultRemoteChangeNotification"), object: nil)
    }
}
