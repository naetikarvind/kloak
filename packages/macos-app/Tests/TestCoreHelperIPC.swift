import Foundation

@main
struct TestCoreHelperIPC {
    @MainActor
    static func main() {
        print("=== Running Kloak Core Background Helper & IPC Tests ===")

        // 1. HelperInstaller paths & constants
        print("\n[1] Verifying HelperInstaller paths & LaunchAgent metadata...")
        assert(HelperInstaller.launchAgentLabel == "com.kloak.helper", "LaunchAgent label mismatch")
        assert(HelperInstaller.launchAgentPlistURL.lastPathComponent == "com.kloak.helper.plist", "Plist name mismatch")
        assert(HelperInstaller.installedHelperExecutableURL.path.hasSuffix("Application Support/Kloak/KloakHelper.app/Contents/MacOS/KloakHelper"), "Helper executable path mismatch")
        assert(IPCServer.socketPath.hasSuffix(".kloak/kloak.sock"), "Socket path mismatch")
        print("✓ HelperInstaller paths & constants valid.")

        // 2. Snapshot, SessionAuditEntry, DuplicateAccountGroup Codable round-trips via AnyCodableValue
        print("\n[2] Testing HelperVaultSnapshot & AnyCodableValue Codable round-trips...")
        let item = VaultItem(
            id: "helper-item-1",
            type: .login,
            title: "GitHub",
            username: "octocat",
            password: "SecretPassword#99",
            urls: ["https://github.com/login"]
        )
        let folder = VaultFolder(id: "f_dev", name: "Development")
        let audit = SessionAuditEntry(
            timestamp: Date(timeIntervalSince1970: 1_700_000_000),
            appTitle: "GitHub",
            domain: "github.com",
            event: "HEALTHY",
            detail: "Verified session"
        )
        let dupGroup = DuplicateAccountGroup(
            id: "github.com_octocat",
            title: "GitHub",
            username: "octocat",
            items: [item],
            isExactMatch: true
        )

        let dupVal = AnyCodableValue.encodeValue(dupGroup)
        assert(dupVal != nil, "DuplicateAccountGroup encode failed")
        let decodedDup = dupVal?.decodeValue(DuplicateAccountGroup.self)
        assert(decodedDup?.id == dupGroup.id && decodedDup?.items.count == 1, "DuplicateAccountGroup decode mismatch")

        let snapshot = HelperVaultSnapshot(
            stateRevision: 42,
            isInitialized: true,
            isUnlocked: true,
            settings: .default,
            items: [item],
            folders: [folder],
            ignoredHealthIssueIds: ["ignored-1"],
            activeBrowserUrl: "https://github.com/settings",
            sessions: [],
            alerts: [],
            auditLog: [audit],
            isMonitoringSessions: true,
            lastError: nil,
            biometricsAvailable: true,
            iCloudSyncEnabled: false,
            iCloudAvailable: false,
            iCloudStatusText: "Disabled",
            helperPid: 12345,
            helperVersion: "1.2.1"
        )

        let snapVal = AnyCodableValue.encodeValue(snapshot)
        assert(snapVal != nil, "Snapshot encode failed")
        let decodedSnap = snapVal?.decodeValue(HelperVaultSnapshot.self)
        assert(decodedSnap?.stateRevision == 42, "Snapshot revision mismatch")
        assert(decodedSnap?.items.first?.title == "GitHub", "Snapshot item mismatch")
        assert(decodedSnap?.folders.first?.name == "Development", "Snapshot folder mismatch")
        assert(decodedSnap?.auditLog.first?.event == "HEALTHY", "Snapshot auditLog mismatch")
        assert(decodedSnap?.activeBrowserUrl == "https://github.com/settings", "Snapshot activeBrowserUrl mismatch")
        print("✓ Codable round-trips passed.")

        // 3. VaultStore defaults to local direct mode for tests & Core Helper
        print("\n[3] Verifying VaultStore default mode isolation...")
        assert(VaultStore.shared.isClientMode == false, "VaultStore should default to isClientMode == false")
        print("✓ VaultStore mode isolation passed.")

        // 4. Optional live helper integration check (when KLOAK_VERIFY_LIVE_HELPER=1)
        if ProcessInfo.processInfo.environment["KLOAK_VERIFY_LIVE_HELPER"] == "1" {
            print("\n[4] Testing live KloakHelper over UDS + TCP without Kloak.app...")
            let ping = HelperClient.pingSync(timeoutSeconds: 2.0)
            assert(ping.reachable, "Expected live KloakHelper to be reachable")
            assert((ping.pid ?? 0) > 0, "Expected valid live KloakHelper PID")

            let statusRes = HelperClient.shared.callSync(method: "vault.status", timeoutSeconds: 2.0)
            guard case .success(let statusVal) = statusRes,
                  let statusDict = statusVal.dictionaryValue,
                  statusDict["isInitialized"] != nil else {
                fatalError("vault.status failed against live KloakHelper")
            }

            let snap = HelperClient.shared.fetchSnapshotSync(timeoutSeconds: 2.0)
            assert(snap != nil, "vault.getSnapshot failed against live KloakHelper")
            assert((snap?.helperPid ?? 0) == ping.pid, "Snapshot helperPid mismatch")
            print("✓ Live KloakHelper RPC passed (PID: \(ping.pid ?? 0), initialized: \(snap?.isInitialized ?? false), unlocked: \(snap?.isUnlocked ?? false)).")
        }

        print("\n============================================================")
        print("🎉 ALL KLOAK CORE HELPER & IPC TESTS PASSED SUCCESSFULLY! 🎉")
        print("============================================================")
    }
}
