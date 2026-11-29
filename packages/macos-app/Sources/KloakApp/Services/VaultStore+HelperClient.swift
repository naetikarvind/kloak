import Foundation
import CryptoKit

@MainActor
extension VaultStore {
    /// Switches this VaultStore instance into frontend client mode backed by KloakHelper.app.
    /// Standalone unit tests and KloakHelper itself leave `isClientMode == false`.
    public func enableHelperClientMode() {
        isClientMode = true
        stopAutoLockTimerPublic()

        _ = HelperInstaller.shared.ensureHelperInstalledAndRunning()

        if let snap = HelperClient.shared.fetchSnapshotSync(timeoutSeconds: 3.0) {
            applyHelperSnapshot(snap)
            isHelperConnected = true
        } else {
            isHelperConnected = false
        }

        HelperClient.shared.startSubscription { [weak self] eventType, params in
            Task { @MainActor [weak self] in
                guard let self = self else { return }
                self.isHelperConnected = true

                if eventType == "browserUrlChanged",
                   let url = params?["url"]?.stringValue,
                   !url.isEmpty {
                    let tabId = params?["tabId"]?.intValue ?? -1
                    NotificationCenter.default.post(
                        name: .kloakBrowserUrlChanged,
                        object: nil,
                        userInfo: ["url": url, "tabId": tabId]
                    )
                }

                await self.refreshSnapshotFromHelper()
            }
        }
    }

    public func refreshSnapshotFromHelper() async {
        guard isClientMode else { return }
        if let snap = await HelperClient.shared.fetchSnapshotAsync(timeoutSeconds: 4.0) {
            isHelperConnected = true
            applyHelperSnapshot(snap)
        } else {
            isHelperConnected = false
        }
    }

    public func refreshSnapshotFromHelperSync() {
        guard isClientMode else { return }
        if let snap = HelperClient.shared.fetchSnapshotSync(timeoutSeconds: 3.0) {
            isHelperConnected = true
            applyHelperSnapshot(snap)
        } else {
            isHelperConnected = false
        }
    }

    public func applyHelperSnapshot(_ snap: HelperVaultSnapshot) {
        let prevUnlocked = self.isUnlocked
        self.hasVault = snap.isInitialized
        self.isUnlocked = snap.isUnlocked
        self.settings = snap.settings
        self.items = snap.items
        self.folders = snap.folders
        self.ignoredHealthIssueIds = Set(snap.ignoredHealthIssueIds)
        self.lastError = snap.lastError
        self.lastSyncedRevision = snap.stateRevision

        #if !KLOAK_HELPER
        AccessibilityAutofillService.shared.updateHotkeyConfig(
            keyCode: snap.settings.autofillHotkeyKeyCode,
            modifiers: snap.settings.autofillHotkeyModifiers,
            enabled: snap.settings.accessibilityAutofillEnabled
        )
        #endif

        SessionMonitorService.shared.applyRemoteSnapshot(
            sessions: snap.sessions,
            alerts: snap.alerts,
            auditLog: snap.auditLog,
            isMonitoring: snap.isMonitoringSessions
        )

        if !snap.activeBrowserUrl.isEmpty {
            NotificationCenter.default.post(
                name: .kloakBrowserUrlChanged,
                object: nil,
                userInfo: ["url": snap.activeBrowserUrl, "tabId": -1]
            )
        }

        if prevUnlocked != snap.isUnlocked {
            NotificationCenter.default.post(
                name: .kloakVaultLockStateChanged,
                object: nil,
                userInfo: ["isUnlocked": snap.isUnlocked]
            )
        }
    }

    /// Executes a fast synchronous RPC against KloakHelper when in client mode, ensuring the
    /// helper is started on demand if unreachable, then pulls the authoritative snapshot.
    @discardableResult
    internal func performHelperRpcSync(
        method: String,
        params: [String: AnyCodableValue]? = nil,
        timeoutSeconds: TimeInterval = 5.0
    ) -> Result<AnyCodableValue, HelperRpcError> {
        var result = HelperClient.shared.callSync(method: method, params: params, timeoutSeconds: timeoutSeconds)
        if case .failure(let err) = result, err.code == -32000 {
            if HelperInstaller.shared.ensureHelperInstalledAndRunning() {
                result = HelperClient.shared.callSync(method: method, params: params, timeoutSeconds: timeoutSeconds)
            }
        }
        refreshSnapshotFromHelperSync()
        return result
    }

    internal func performHelperRpcAsync(
        method: String,
        params: [String: AnyCodableValue]? = nil,
        timeoutSeconds: TimeInterval = 45.0
    ) async -> Result<AnyCodableValue, HelperRpcError> {
        var result = await HelperClient.shared.callAsync(method: method, params: params, timeoutSeconds: timeoutSeconds)
        if case .failure(let err) = result, err.code == -32000 {
            if HelperInstaller.shared.ensureHelperInstalledAndRunning() {
                result = await HelperClient.shared.callAsync(method: method, params: params, timeoutSeconds: timeoutSeconds)
            }
        }
        await refreshSnapshotFromHelper()
        return result
    }
}
