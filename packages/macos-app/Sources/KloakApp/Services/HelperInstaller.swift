import Foundation
import Darwin

public struct HelperRuntimeStatus: Sendable {
    public var isInstalled: Bool
    public var isAutoStartEnabled: Bool
    public var isRunning: Bool
    public var pid: Int32?
    public var version: String?
    public var socketPath: String
    public var installedBundlePath: String
    public var launchAgentPath: String
}

@MainActor
public final class HelperInstaller: ObservableObject {
    public static let shared = HelperInstaller()

    nonisolated public static let launchAgentLabel = "com.kloak.helper"

    nonisolated public static var supportDirectoryURL: URL {
        FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/Application Support/Kloak", isDirectory: true)
    }

    nonisolated public static var installedHelperBundleURL: URL {
        supportDirectoryURL.appendingPathComponent("KloakHelper.app", isDirectory: true)
    }

    nonisolated public static var installedHelperExecutableURL: URL {
        installedHelperBundleURL.appendingPathComponent("Contents/MacOS/KloakHelper", isDirectory: false)
    }

    nonisolated public static var launchAgentPlistURL: URL {
        FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/LaunchAgents", isDirectory: true)
            .appendingPathComponent("\(launchAgentLabel).plist", isDirectory: false)
    }

    nonisolated public static var logsDirectoryURL: URL {
        IPCServer.socketURL.deletingLastPathComponent().appendingPathComponent("logs", isDirectory: true)
    }

    nonisolated public static var logFileURL: URL {
        logsDirectoryURL.appendingPathComponent("kloak-helper.log", isDirectory: false)
    }

    @Published public var isInstalled: Bool = false
    @Published public var isAutoStartEnabled: Bool = true
    @Published public var isHelperRunning: Bool = false
    @Published public var helperPid: Int32? = nil
    @Published public var helperVersion: String? = nil
    @Published public var lastError: String? = nil

    public init() {}

    nonisolated public static func findSourceHelperBundle() -> URL? {
        let fm = FileManager.default
        let bundleURL = Bundle.main.bundleURL

        var candidates: [URL] = [
            bundleURL.appendingPathComponent("Contents/Helpers/KloakHelper.app", isDirectory: true),
            bundleURL.deletingLastPathComponent().appendingPathComponent("KloakHelper.app", isDirectory: true),
            URL(fileURLWithPath: "/Applications/Kloak.app/Contents/Helpers/KloakHelper.app", isDirectory: true),
            URL(fileURLWithPath: "/Applications/KloakHelper.app", isDirectory: true)
        ]

        // Dev fallback inside current working tree dist/
        let cwd = URL(fileURLWithPath: fm.currentDirectoryPath, isDirectory: true)
        candidates.append(cwd.appendingPathComponent("dist/KloakHelper.app", isDirectory: true))
        candidates.append(cwd.appendingPathComponent("dist/Kloak.app/Contents/Helpers/KloakHelper.app", isDirectory: true))

        for candidate in candidates {
            let execURL = candidate.appendingPathComponent("Contents/MacOS/KloakHelper", isDirectory: false)
            if fm.isExecutableFile(atPath: execURL.path) {
                return candidate
            }
        }
        return nil
    }

    nonisolated public static func readAutoStartPreference() -> Bool {
        let plistPath = launchAgentPlistURL.path
        guard let data = try? Data(contentsOf: URL(fileURLWithPath: plistPath)),
              let dict = try? PropertyListSerialization.propertyList(from: data, format: nil) as? [String: Any] else {
            return true
        }
        return (dict["RunAtLoad"] as? Bool) ?? true
    }

    nonisolated public static func queryRuntimeStatus() -> HelperRuntimeStatus {
        let fm = FileManager.default
        let execExists = fm.isExecutableFile(atPath: installedHelperExecutableURL.path)
        let autoStart = readAutoStartPreference()
        let pingResult = HelperClient.pingSync(timeoutSeconds: 0.45)
        return HelperRuntimeStatus(
            isInstalled: execExists,
            isAutoStartEnabled: autoStart,
            isRunning: pingResult.reachable,
            pid: pingResult.pid,
            version: pingResult.version,
            socketPath: IPCServer.socketPath,
            installedBundlePath: installedHelperBundleURL.path,
            launchAgentPath: launchAgentPlistURL.path
        )
    }

    public func refreshStatus() {
        let status = Self.queryRuntimeStatus()
        self.isInstalled = status.isInstalled
        self.isAutoStartEnabled = status.isAutoStartEnabled
        self.isHelperRunning = status.isRunning
        self.helperPid = status.pid
        self.helperVersion = status.version
    }

    @discardableResult
    public func ensureHelperInstalledAndRunning(autoStartOnBoot: Bool? = nil) -> Bool {
        // 1. If launched inside KloakHelper itself, skip installer loop
        if Bundle.main.bundleIdentifier == Self.launchAgentLabel {
            return true
        }

        let fm = FileManager.default
        let sourceBundle = Self.findSourceHelperBundle()
        let destBundle = Self.installedHelperBundleURL
        let destExec = Self.installedHelperExecutableURL

        var updatedBinary = false

        if let source = sourceBundle {
            let sourceExec = source.appendingPathComponent("Contents/MacOS/KloakHelper", isDirectory: false)
            let needsCopy: Bool = {
                guard fm.isExecutableFile(atPath: destExec.path) else { return true }
                guard let sAttr = try? fm.attributesOfItem(atPath: sourceExec.path),
                      let dAttr = try? fm.attributesOfItem(atPath: destExec.path) else {
                    return true
                }
                let sDate = sAttr[.modificationDate] as? Date ?? Date.distantPast
                let dDate = dAttr[.modificationDate] as? Date ?? Date.distantPast
                let sSize = sAttr[.size] as? NSNumber ?? 0
                let dSize = dAttr[.size] as? NSNumber ?? -1
                return sSize != dSize || sDate.timeIntervalSince(dDate) > 1.0
            }()

            if needsCopy {
                do {
                    stopHelperProcessForUpgrade()
                    try fm.createDirectory(at: Self.supportDirectoryURL, withIntermediateDirectories: true)
                    let stagingURL = Self.supportDirectoryURL.appendingPathComponent("KloakHelper.app.staging", isDirectory: true)
                    if fm.fileExists(atPath: stagingURL.path) {
                        try fm.removeItem(at: stagingURL)
                    }
                    let ditto = Process()
                    ditto.launchPath = "/usr/bin/ditto"
                    ditto.arguments = [source.path, stagingURL.path]
                    try ditto.run()
                    ditto.waitUntilExit()

                    if ditto.terminationStatus == 0 {
                        if fm.fileExists(atPath: destBundle.path) {
                            try fm.removeItem(at: destBundle)
                        }
                        try fm.moveItem(at: stagingURL, to: destBundle)
                        updatedBinary = true
                    }
                } catch {
                    self.lastError = "Failed to install KloakHelper: \(error.localizedDescription)"
                }
            }
        }

        let desiredAutoStart = autoStartOnBoot ?? Self.readAutoStartPreference()
        _ = writeLaunchAgentPlist(autoStart: desiredAutoStart)
        IPCServer.installNativeMessagingManifests()

        let ping = HelperClient.pingSync(timeoutSeconds: 0.35)
        if ping.reachable && !updatedBinary {
            refreshStatus()
            return true
        }

        let started = startOrBootstrapHelper(autoStart: desiredAutoStart)
        refreshStatus()
        return started
    }

    @discardableResult
    public func setAutoStartOnLogin(_ enabled: Bool) -> Bool {
        let wasRunning = Self.queryRuntimeStatus().isRunning
        _ = writeLaunchAgentPlist(autoStart: enabled)

        let uid = getuid()
        if enabled {
            _ = runLaunchctl(["bootout", "gui/\(uid)/\(Self.launchAgentLabel)"])
            _ = runLaunchctl(["bootstrap", "gui/\(uid)", Self.launchAgentPlistURL.path])
            _ = runLaunchctl(["kickstart", "gui/\(uid)/\(Self.launchAgentLabel)"])
        } else {
            _ = runLaunchctl(["bootout", "gui/\(uid)/\(Self.launchAgentLabel)"])
            // Wait briefly for LaunchAgent teardown, then keep active session alive on-demand
            usleep(200_000)
            if wasRunning || !HelperClient.pingSync(timeoutSeconds: 0.25).reachable {
                launchHelperDetached()
            }
        }

        _ = waitForHelperReady(timeoutSeconds: 2.5)
        refreshStatus()
        return Self.queryRuntimeStatus().isRunning
    }

    @discardableResult
    public func restartHelper() -> Bool {
        let autoStart = Self.readAutoStartPreference()
        stopHelperProcessForUpgrade()
        let ok = startOrBootstrapHelper(autoStart: autoStart)
        refreshStatus()
        return ok
    }

    private func writeLaunchAgentPlist(autoStart: Bool) -> Bool {
        let fm = FileManager.default
        let launchAgentsDir = Self.launchAgentPlistURL.deletingLastPathComponent()
        try? fm.createDirectory(at: launchAgentsDir, withIntermediateDirectories: true)
        try? fm.createDirectory(at: Self.logsDirectoryURL, withIntermediateDirectories: true)
        try? fm.createDirectory(at: IPCServer.socketURL.deletingLastPathComponent(), withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])

        let execPath = fm.isExecutableFile(atPath: Self.installedHelperExecutableURL.path)
            ? Self.installedHelperExecutableURL.path
            : (Self.findSourceHelperBundle()?.appendingPathComponent("Contents/MacOS/KloakHelper").path ?? Self.installedHelperExecutableURL.path)

        let plistDict: [String: Any] = [
            "Label": Self.launchAgentLabel,
            "ProgramArguments": [execPath],
            "RunAtLoad": autoStart,
            "KeepAlive": autoStart,
            "ProcessType": "Interactive",
            "LimitLoadToSessionType": "Aqua",
            "WorkingDirectory": IPCServer.socketURL.deletingLastPathComponent().path,
            "StandardOutPath": Self.logFileURL.path,
            "StandardErrorPath": Self.logFileURL.path
        ]

        guard let data = try? PropertyListSerialization.data(fromPropertyList: plistDict, format: .xml, options: 0) else {
            return false
        }

        do {
            try data.write(to: Self.launchAgentPlistURL, options: .atomic)
            return true
        } catch {
            self.lastError = "Failed writing LaunchAgent plist: \(error.localizedDescription)"
            return false
        }
    }

    private func stopHelperProcessForUpgrade() {
        let uid = getuid()
        _ = runLaunchctl(["bootout", "gui/\(uid)/\(Self.launchAgentLabel)"])
        let killTask = Process()
        killTask.launchPath = "/usr/bin/pkill"
        killTask.arguments = ["-f", "Contents/MacOS/KloakHelper"]
        try? killTask.run()
        killTask.waitUntilExit()
        usleep(180_000)
    }

    private func startOrBootstrapHelper(autoStart: Bool) -> Bool {
        let uid = getuid()
        if autoStart && FileManager.default.fileExists(atPath: Self.launchAgentPlistURL.path) {
            _ = runLaunchctl(["bootout", "gui/\(uid)/\(Self.launchAgentLabel)"])
            let bootStatus = runLaunchctl(["bootstrap", "gui/\(uid)", Self.launchAgentPlistURL.path])
            if bootStatus == 0 {
                _ = runLaunchctl(["kickstart", "-k", "gui/\(uid)/\(Self.launchAgentLabel)"])
                if waitForHelperReady(timeoutSeconds: 2.5) {
                    return true
                }
            } else {
                // Legacy launchctl fallback for environments where Aqua bootstrap isn't allowed
                _ = runLaunchctl(["load", "-w", Self.launchAgentPlistURL.path])
                if waitForHelperReady(timeoutSeconds: 2.0) {
                    return true
                }
            }
        }

        launchHelperDetached()
        return waitForHelperReady(timeoutSeconds: 3.0)
    }

    private func launchHelperDetached() {
        let bundleURL: URL? = {
            if FileManager.default.isExecutableFile(atPath: Self.installedHelperExecutableURL.path) {
                return Self.installedHelperBundleURL
            }
            return Self.findSourceHelperBundle()
        }()
        guard let targetBundle = bundleURL else { return }

        let openTask = Process()
        openTask.launchPath = "/usr/bin/open"
        openTask.arguments = ["-gj", targetBundle.path]
        openTask.standardOutput = Pipe()
        openTask.standardError = Pipe()
        try? openTask.run()
        openTask.waitUntilExit()

        if !HelperClient.pingSync(timeoutSeconds: 0.25).reachable {
            let execURL = targetBundle.appendingPathComponent("Contents/MacOS/KloakHelper")
            if FileManager.default.isExecutableFile(atPath: execURL.path) {
                let proc = Process()
                proc.launchPath = execURL.path
                proc.standardOutput = FileHandle.nullDevice
                proc.standardError = FileHandle.nullDevice
                try? proc.run()
            }
        }
    }

    private func waitForHelperReady(timeoutSeconds: TimeInterval) -> Bool {
        let deadline = Date().addingTimeInterval(timeoutSeconds)
        while Date() < deadline {
            if HelperClient.pingSync(timeoutSeconds: 0.25).reachable {
                return true
            }
            usleep(100_000)
        }
        return false
    }

    @discardableResult
    private func runLaunchctl(_ arguments: [String]) -> Int32 {
        let task = Process()
        task.launchPath = "/bin/launchctl"
        task.arguments = arguments
        task.standardOutput = Pipe()
        task.standardError = Pipe()
        do {
            try task.run()
            task.waitUntilExit()
            return task.terminationStatus
        } catch {
            return -1
        }
    }
}
