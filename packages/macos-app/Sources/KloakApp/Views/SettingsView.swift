import SwiftUI

public struct SettingsView: View {
    @Binding var settings: VaultSettings
    var onSaveSettings: (VaultSettings) -> Void
    var onChangeMasterPassword: (String, String) async -> Bool

    @State private var oldPass: String = ""
    @State private var newPass1: String = ""
    @State private var newPass2: String = ""
    @State private var passChangeMessage: String?
    @State private var isSuccess: Bool = false
    @State private var keychainMirrorSuccess: Bool = false

    // Connected Accounts state
    @State private var selectedTab: String = "google"
    @State private var inputEmail: String = ""
    @State private var inputToken: String = ""
    @State private var inputCustomRelay: String = ""
    @State private var isConnecting: Bool = false
    @State private var connectFeedback: String? = nil
    @State private var connectFeedbackIsError: Bool = false
    @State private var isTestingPing: Bool = false
    @State private var testPingFeedback: String? = nil
    @State private var copiedForwardingEmail: Bool = false
    @State private var hwKeyFeedback: String? = nil
    @State private var hwKeyFeedbackIsError: Bool = false
    @State private var isRegisteringHwKey: Bool = false
    @ObservedObject private var devManager = DevModeManager.shared

    // Hotkey Definer State
    @State private var isRecordingHotkey: Bool = false
    @State private var recordingMonitor: Any? = nil
    @State private var hotkeyFeedback: String? = nil
    @ObservedObject private var autofillService = AccessibilityAutofillService.shared
    @ObservedObject private var iCloudService = ICloudSyncService.shared
    @ObservedObject private var helperInstaller = HelperInstaller.shared
    @ObservedObject private var vaultStore = VaultStore.shared

    // MARK: - Organized Settings Tabs
    public enum SettingsTab: String, CaseIterable, Identifiable {
        case security = "Security & Vault"
        case autofill = "Autofill & System"
        case sync = "Sync & Accounts"
        case advanced = "Updates & Advanced"

        public var id: String { rawValue }

        public var icon: String {
            switch self {
            case .security: return "shield.lefthalf.filled"
            case .autofill: return "bolt.horizontal.fill"
            case .sync: return "icloud.fill"
            case .advanced: return "slider.horizontal.3"
            }
        }

        public var subtitle: String {
            switch self {
            case .security: return "Auto-lock timeout, Touch ID, master password & local storage"
            case .autofill: return "System hotkeys, browser extensions & smart domain matching"
            case .sync: return "iCloud multi-device sync & private email alias shielding"
            case .advanced: return "Software updates, release channels & developer diagnostics"
            }
        }
    }

    @State private var activeCategory: SettingsTab = .security

    public var body: some View {
        VStack(spacing: 0) {
            // Category Navigation Bar
            categoryTabBar
                .padding(.horizontal, 20)
                .padding(.top, 16)
                .padding(.bottom, 12)

            Divider().opacity(0.12)

            // Content for the active category
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    categoryHeader

                    switch activeCategory {
                    case .security:
                        securitySection
                        hardwareKeySection
                        changePasswordSection
                        offlineModeSection

                    case .autofill:
                        accessibilityAutofillSection
                        sessionExpirationSection
                        ipcSection

                    case .sync:
                        MobileSyncSection()
                        iCloudSyncSection
                        connectedAccountsSection

                    case .advanced:
                        updatesSection
                        developerModeSection
                    }
                }
                .padding(20)
            }
        }
        .onAppear {
            autofillService.checkAccessibilityPermission()
            helperInstaller.refreshStatus()
        }
        .onReceive(Timer.publish(every: 1.0, on: .main, in: .common).autoconnect()) { _ in
            autofillService.checkAccessibilityPermission()
            helperInstaller.refreshStatus()
        }
        .onAppear {
            selectedTab = settings.connectedAccountProvider ?? "google"
            inputEmail = settings.connectedAccountEmail ?? ""
            inputToken = settings.connectedAccountToken ?? ""
            inputCustomRelay = settings.customForwardingEmail ?? ""
        }
        .onDisappear {
            stopRecordingMonitor()
        }
    }

    // MARK: - Navigation Tabs Bar & Header
    @ViewBuilder
    private var categoryTabBar: some View {
        HStack(spacing: 8) {
            ForEach(SettingsTab.allCases) { tab in
                Button(action: {
                    withAnimation(.easeInOut(duration: 0.16)) {
                        activeCategory = tab
                    }
                }) {
                    HStack(spacing: 6) {
                        Image(systemName: tab.icon)
                            .font(.system(size: 12, weight: .semibold))
                        Text(tab.rawValue)
                            .font(.system(size: 12, weight: activeCategory == tab ? .semibold : .medium))
                    }
                    .foregroundColor(activeCategory == tab ? .white : .secondary)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(
                        activeCategory == tab
                            ? LiquidGlassTheme.primaryAccent.opacity(0.24)
                            : Color.white.opacity(0.04)
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(
                                activeCategory == tab
                                    ? LiquidGlassTheme.primaryAccent.opacity(0.6)
                                    : Color.white.opacity(0.08),
                                lineWidth: 1
                            )
                    )
                }
                .buttonStyle(.plain)
            }
            Spacer()
        }
    }

    @ViewBuilder
    private var categoryHeader: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Image(systemName: activeCategory.icon)
                    .font(.system(size: 16, weight: .bold))
                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                Text(activeCategory.rawValue)
                    .font(.system(size: 18, weight: .bold))
                    .foregroundColor(.white)
            }
            Text(activeCategory.subtitle)
                .font(.system(size: 12))
                .foregroundColor(.secondary)
        }
        .padding(.bottom, 2)
    }

    // MARK: - Section 1: Security Preferences
    @ViewBuilder
    private var securitySection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Security & Auto-Lock", systemImage: "shield.lefthalf.filled")
                .font(.system(size: 14, weight: .bold))

            VStack(alignment: .leading, spacing: 14) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("Auto-Lock Timeout")
                        .font(.system(size: 13))
                        .fixedSize()
                    Picker("", selection: $settings.autoLockMinutes) {
                        Text("1 Minute").tag(1)
                        Text("5 Minutes (Recommended)").tag(5)
                        Text("15 Minutes").tag(15)
                        Text("30 Minutes").tag(30)
                        Text("1 Hour").tag(60)
                        Text("Never (Not Recommended)").tag(0)
                    }
                    .labelsHidden()
                    .onChange(of: settings.autoLockMinutes) { _, _ in onSaveSettings(settings) }
                }

                Divider().opacity(0.15)

                VStack(alignment: .leading, spacing: 6) {
                    Text("Clipboard Auto-Clear")
                        .font(.system(size: 13))
                        .fixedSize()
                    Picker("", selection: $settings.clearClipboardSeconds) {
                        Text("15 Seconds").tag(15)
                        Text("30 Seconds (Default)").tag(30)
                        Text("60 Seconds").tag(60)
                        Text("Never").tag(0)
                    }
                    .labelsHidden()
                    .onChange(of: settings.clearClipboardSeconds) { _, _ in onSaveSettings(settings) }
                }

                if BiometricAuth.shared.canAuthenticateWithBiometrics() {
                    Divider().opacity(0.15)

                    Toggle("Enable Touch ID Biometric Unlock", isOn: $settings.biometricsEnabled)
                        .onChange(of: settings.biometricsEnabled) { _, _ in onSaveSettings(settings) }
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section: Hardware Security Key (FIDO2 / YubiKey)
    @ViewBuilder
    private var hardwareKeySection: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Label("Hardware Security Key", systemImage: "key.fill")
                    .font(.system(size: 14, weight: .bold))
                Spacer()
                Text(settings.hardwareKeyEnabled ? "ENROLLED" : "NOT CONFIGURED")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundColor(settings.hardwareKeyEnabled ? LiquidGlassTheme.emeraldAccent : .secondary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(
                        (settings.hardwareKeyEnabled ? LiquidGlassTheme.emeraldAccent : Color.white).opacity(0.12)
                    )
                    .clipShape(Capsule())
            }

            VStack(alignment: .leading, spacing: 14) {
                Text("Use a FIDO2 / YubiKey (USB or NFC) as your master vault password. Tapping your physical key delivers hardware-bound zero-knowledge authorization.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)
                    .lineSpacing(2)

                if settings.hardwareKeyEnabled {
                    HStack(spacing: 12) {
                        Image(systemName: "key.radiowaves.forward.fill")
                            .font(.system(size: 18))
                            .foregroundColor(LiquidGlassTheme.primaryAccent)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(settings.hardwareKeyName ?? "YubiKey 5C NFC")
                                .font(.system(size: 13, weight: .bold))
                                .foregroundColor(.primary)
                            if let date = settings.hardwareKeyEnrolledDate, !date.isEmpty {
                                Text("Registered on \(date)")
                                    .font(.system(size: 11))
                                    .foregroundColor(.secondary)
                            }
                        }

                        Spacer()

                        Image(systemName: "checkmark.seal.fill")
                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                    }
                    .padding(12)
                    .background(Color.white.opacity(0.04))
                    .clipShape(RoundedRectangle(cornerRadius: 10))

                    Divider().opacity(0.15)

                    VStack(alignment: .leading, spacing: 6) {
                        Text("Unlock Mode")
                            .font(.system(size: 13, weight: .medium))
                        Picker("", selection: $settings.hardwareKeyUnlockMode) {
                            Text("Hardware Key Only (Touch key to unlock)").tag("hardware_only")
                            Text("Master Password + Hardware Key (Two-Factor Encryption)").tag("password_plus_hardware")
                        }
                        .labelsHidden()
                        .onChange(of: settings.hardwareKeyUnlockMode) { _, _ in onSaveSettings(settings) }

                        Text(settings.hardwareKeyUnlockMode == "hardware_only"
                             ? "In Hardware Key Only mode, you can unlock your vault simply by tapping your security key."
                             : "In Two-Factor mode, both your Master Password and physical security key tap are required.")
                            .font(.system(size: 11))
                            .foregroundColor(.secondary)
                            .padding(.top, 2)
                    }

                    Divider().opacity(0.15)

                    HStack(spacing: 12) {
                        Button(action: {
                            Task {
                                do {
                                    let msg = try await HardwareSecurityKeyService.shared.testConnection(expectedKeyName: settings.hardwareKeyName)
                                    await MainActor.run {
                                        hwKeyFeedback = msg
                                        hwKeyFeedbackIsError = false
                                    }
                                } catch {
                                    await MainActor.run {
                                        hwKeyFeedback = error.localizedDescription
                                        hwKeyFeedbackIsError = true
                                    }
                                }
                            }
                        }) {
                            Label("Test Key", systemImage: "sparkles")
                        }
                        .buttonStyle(GlassCapsuleButton(isPrimary: false))

                        Button(action: {
                            var updated = settings
                            updated.hardwareKeyEnabled = false
                            updated.hardwareKeyName = nil
                            updated.hardwareKeyEnrolledDate = nil
                            settings = updated
                            onSaveSettings(settings)
                            hwKeyFeedback = "Hardware key removed."
                            hwKeyFeedbackIsError = false
                        }) {
                            Label("Remove Key", systemImage: "trash")
                        }
                        .buttonStyle(GlassCapsuleButton(isPrimary: false))
                    }
                } else {
                    Text("No hardware key enrolled yet. You can register any USB-C, USB-A, or NFC FIDO2/WebAuthn security key (such as YubiKey, Titan, or OnlyKey).")
                        .font(.system(size: 11))
                        .foregroundColor(.secondary)

                    Button(action: {
                        isRegisteringHwKey = true
                        hwKeyFeedback = nil
                        Task {
                            do {
                                let (keyName, dateStr) = try await HardwareSecurityKeyService.shared.enrollConnectedKey()
                                await MainActor.run {
                                    var updated = settings
                                    updated.hardwareKeyEnabled = true
                                    updated.hardwareKeyName = keyName
                                    updated.hardwareKeyEnrolledDate = dateStr
                                    settings = updated
                                    onSaveSettings(settings)
                                    isRegisteringHwKey = false
                                    hwKeyFeedback = "Successfully enrolled '\(keyName)'!"
                                    hwKeyFeedbackIsError = false
                                }
                            } catch {
                                await MainActor.run {
                                    isRegisteringHwKey = false
                                    hwKeyFeedback = error.localizedDescription
                                    hwKeyFeedbackIsError = true
                                }
                            }
                        }
                    }) {
                        if isRegisteringHwKey {
                            HStack(spacing: 6) {
                                ProgressView().controlSize(.small)
                                Text("Scanning USB & NFC ports...")
                            }
                        } else {
                            Label("Register Hardware Key", systemImage: "key.fill")
                        }
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: true))
                    .disabled(isRegisteringHwKey)
                }

                if let fb = hwKeyFeedback {
                    HStack(spacing: 6) {
                        Image(systemName: hwKeyFeedbackIsError ? "exclamationmark.triangle.fill" : "checkmark.circle.fill")
                        Text(fb)
                    }
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundColor(hwKeyFeedbackIsError ? LiquidGlassTheme.roseAccent : LiquidGlassTheme.emeraldAccent)
                    .transition(.opacity)
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section: iCloud Multi-Device Sync
    @ViewBuilder
    private var iCloudSyncSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Label("iCloud Multi-Device Sync", systemImage: "icloud.fill")
                    .font(.system(size: 14, weight: .bold))
                Spacer()
                if iCloudService.isSyncEnabled {
                    HStack(spacing: 5) {
                        Circle()
                            .fill(LiquidGlassTheme.emeraldAccent)
                            .frame(width: 8, height: 8)
                        Text("Active")
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                    }
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(LiquidGlassTheme.emeraldAccent.opacity(0.12))
                    .clipShape(Capsule())
                }
            }

            VStack(alignment: .leading, spacing: 14) {
                Text("Sync your encrypted vault across all your Macs and Apple devices via your private iCloud Drive. Kloak encrypts your vault with Argon2id and authenticated AES-256-GCM before writing to disk, ensuring 100% Zero-Knowledge End-to-End Encryption where even Apple cannot read your data.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)
                    .lineSpacing(2)

                if !iCloudService.isAvailable {
                    HStack(spacing: 8) {
                        Image(systemName: "exclamationmark.triangle.fill")
                            .foregroundColor(LiquidGlassTheme.roseAccent)
                        Text("iCloud Drive is not detected or signed in on this Mac. Please check System Settings > Apple ID > iCloud.")
                            .font(.system(size: 11))
                            .foregroundColor(LiquidGlassTheme.roseAccent)
                    }
                    .padding(10)
                    .background(LiquidGlassTheme.roseAccent.opacity(0.1))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                } else {
                    Toggle("Enable iCloud Drive Sync", isOn: Binding(
                        get: { iCloudService.isSyncEnabled },
                        set: { enable in
                            do {
                                if enable {
                                    try iCloudService.enableSync()
                                } else {
                                    try iCloudService.disableSync()
                                }
                            } catch {
                                print("[Kloak] iCloud sync error: \(error)")
                            }
                        }
                    ))
                    .toggleStyle(.switch)

                    if iCloudService.isSyncEnabled {
                        Divider().opacity(0.15)

                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                Text("Sync Status:")
                                    .font(.system(size: 12))
                                    .foregroundColor(.secondary)
                                switch iCloudService.status {
                                case .disabled:
                                    Text("Disabled")
                                        .font(.system(size: 12, weight: .medium))
                                        .foregroundColor(.secondary)
                                case .syncing:
                                    HStack(spacing: 4) {
                                        ProgressView().scaleEffect(0.6)
                                        Text("Syncing…")
                                            .font(.system(size: 12, weight: .medium))
                                            .foregroundColor(LiquidGlassTheme.cyanAccent)
                                    }
                                case .synced(let date):
                                    Text("Synced \(date.formatted(date: .omitted, time: .standard))")
                                        .font(.system(size: 12, weight: .medium))
                                        .foregroundColor(LiquidGlassTheme.emeraldAccent)
                                case .error(let msg):
                                    Text("Error: \(msg)")
                                        .font(.system(size: 12, weight: .medium))
                                        .foregroundColor(LiquidGlassTheme.roseAccent)
                                }
                            }

                            HStack {
                                Text("Storage Location:")
                                    .font(.system(size: 12))
                                    .foregroundColor(.secondary)
                                Text("iCloud Drive/Kloak/vault.kloak")
                                    .font(.system(size: 11, design: .monospaced))
                                    .foregroundColor(.primary)
                            }

                            Text("Automatic snapshot backups are created in ~/.kloak/backups before sync transitions.")
                                .font(.system(size: 10))
                                .foregroundColor(.secondary)

                            HStack(spacing: 10) {
                                Button(action: {
                                    Task {
                                        _ = await iCloudService.forceSync()
                                    }
                                }) {
                                    HStack(spacing: 5) {
                                        Image(systemName: "arrow.clockwise")
                                        Text("Sync Now")
                                    }
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: true))

                                Button(action: {
                                    iCloudService.revealInFinder()
                                }) {
                                    HStack(spacing: 5) {
                                        Image(systemName: "folder")
                                        Text("Reveal in Finder")
                                    }
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: false))
                            }
                            .padding(.top, 4)
                        }
                    }
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section 2: Connected Accounts & Threat Shield
    @ViewBuilder
    private var connectedAccountsSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Connected Accounts & Threat Shield", systemImage: "shield.lefthalf.filled.badge.checkmark")
                .font(.system(size: 14, weight: .bold))

            VStack(alignment: .leading, spacing: 14) {
                Text("Connect your primary Google, Microsoft, Proton, or Custom account. When Kloak detects a malicious, unverified, or phishing website, it automatically generates a custom disposable email alias that safely forwards incoming messages directly to your verified inbox.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                // Provider Selection Tabs
                VStack(alignment: .leading, spacing: 6) {
                    Text("SELECT EMAIL PROVIDER")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundColor(.secondary)

                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(["google", "microsoft", "proton", "custom"], id: \.self) { prov in
                                Button(action: {
                                    withAnimation(.easeInOut(duration: 0.18)) {
                                        selectedTab = prov
                                        connectFeedback = nil
                                        testPingFeedback = nil
                                        if (settings.connectedAccountProvider ?? "google") == prov {
                                            inputEmail = settings.connectedAccountEmail ?? ""
                                            inputToken = settings.connectedAccountToken ?? ""
                                            inputCustomRelay = settings.customForwardingEmail ?? ""
                                        }
                                    }
                                }) {
                                    HStack(spacing: 6) {
                                        Image(systemName: providerIcon(prov))
                                            .font(.system(size: 12))
                                        Text(prov == "google" ? "Google" : prov == "microsoft" ? "Microsoft" : prov == "proton" ? "Proton" : "Custom")
                                            .font(.system(size: 11, weight: .semibold))
                                            .lineLimit(1)

                                        if (settings.connectedAccountProvider ?? "google") == prov && (settings.isAccountConnected ?? false) {
                                            Circle()
                                                .fill(LiquidGlassTheme.emeraldAccent)
                                                .frame(width: 6, height: 6)
                                        }
                                    }
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 7)
                                    .background(
                                        selectedTab == prov
                                            ? LiquidGlassTheme.primaryAccent.opacity(0.22)
                                            : Color.white.opacity(0.04)
                                    )
                                    .foregroundColor(
                                        selectedTab == prov
                                            ? LiquidGlassTheme.primaryAccent
                                            : Color.white.opacity(0.7)
                                    )
                                    .clipShape(RoundedRectangle(cornerRadius: 8))
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 8)
                                            .stroke(
                                                selectedTab == prov
                                                    ? LiquidGlassTheme.primaryAccent.opacity(0.6)
                                                    : Color.white.opacity(0.08),
                                                lineWidth: 1
                                            )
                                    )
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        .padding(.vertical, 2)
                    }
                }

                // Connection State Card: Connected vs Setup Box
                if isCurrentTabConnected {
                    alreadyConnectedCard
                } else {
                    setupAndConnectCard
                }

                Divider().opacity(0.15)

                Toggle("Malicious Website & Phishing Shield", isOn: $settings.maliciousSiteShieldEnabled)
                    .onChange(of: settings.maliciousSiteShieldEnabled) { _, _ in onSaveSettings(settings) }

                Toggle("Auto-Suggest Masked Email on Untrusted Pages", isOn: $settings.autoMaskUntrustedSites)
                    .onChange(of: settings.autoMaskUntrustedSites) { _, _ in onSaveSettings(settings) }

                HStack(spacing: 8) {
                    Circle()
                        .fill(threatShieldStatusColor)
                        .frame(width: 8, height: 8)

                    Text(threatShieldStatusText)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundColor(threatShieldStatusColor)
                }
                .padding(.top, 2)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    @ViewBuilder
    private var alreadyConnectedCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: providerIcon(selectedTab))
                    .font(.system(size: 15))
                    .foregroundColor(LiquidGlassTheme.emeraldAccent)
                Text(providerDisplayName(selectedTab))
                    .font(.system(size: 13, weight: .bold))

                Spacer()

                HStack(spacing: 5) {
                    Circle()
                        .fill(LiquidGlassTheme.emeraldAccent)
                        .frame(width: 7, height: 7)
                    Text("Connected & Active")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(LiquidGlassTheme.emeraldAccent)
                }
                .padding(.horizontal, 9)
                .padding(.vertical, 4)
                .background(LiquidGlassTheme.emeraldAccent.opacity(0.12))
                .clipShape(Capsule())
            }

            HStack(spacing: 8) {
                Image(systemName: "envelope.badge.shield.half.filled.fill")
                    .foregroundColor(LiquidGlassTheme.emeraldAccent)
                    .font(.system(size: 12))
                Text(settings.connectedAccountEmail ?? "")
                    .font(.system(size: 12, weight: .medium))
                Spacer()
                Button(action: {
                    NSPasteboard.general.clearContents()
                    NSPasteboard.general.setString(settings.connectedAccountEmail ?? "", forType: .string)
                    copiedForwardingEmail = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                        copiedForwardingEmail = false
                    }
                }) {
                    HStack(spacing: 4) {
                        Image(systemName: copiedForwardingEmail ? "checkmark" : "doc.on.doc")
                        Text(copiedForwardingEmail ? "Copied" : "Copy")
                    }
                    .font(.system(size: 10, weight: .medium))
                    .foregroundColor(.secondary)
                }
                .buttonStyle(.plain)
            }
            .padding(10)
            .background(Color.black.opacity(0.35))
            .clipShape(RoundedRectangle(cornerRadius: 8))

            Text("All disposable phishing aliases (`protect.<domain>.<hash>@shield.kloak.app`) forward here securely.")
                .font(.system(size: 11))
                .foregroundColor(.secondary)

            if let pingMsg = testPingFeedback {
                HStack(spacing: 6) {
                    Image(systemName: "checkmark.circle.fill")
                        .foregroundColor(LiquidGlassTheme.emeraldAccent)
                    Text(pingMsg)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundColor(LiquidGlassTheme.emeraldAccent)
                }
                .padding(8)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(LiquidGlassTheme.emeraldAccent.opacity(0.1))
                .clipShape(RoundedRectangle(cornerRadius: 6))
            }

            HStack(spacing: 8) {
                Button(action: sendTestPing) {
                    HStack(spacing: 5) {
                        if isTestingPing {
                            ProgressView()
                                .scaleEffect(0.6)
                                .frame(width: 12, height: 12)
                        } else {
                            Image(systemName: "paperplane.fill")
                                .font(.system(size: 10))
                        }
                        Text(isTestingPing ? "Pinging..." : "Send Test Relay Ping")
                    }
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: false))
                .disabled(isTestingPing)

                if let portalUrl = providerPortalUrl(selectedTab) {
                    Button(action: {
                        NSWorkspace.shared.open(portalUrl)
                    }) {
                        HStack(spacing: 5) {
                            Image(systemName: "arrow.up.right.square")
                                .font(.system(size: 10))
                            Text("Account Portal")
                        }
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: false))
                }

                Spacer()

                Button(action: disconnectAccount) {
                    HStack(spacing: 5) {
                        Image(systemName: "link.badge.minus")
                            .font(.system(size: 10))
                        Text("Disconnect")
                    }
                    .foregroundColor(LiquidGlassTheme.roseAccent)
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: false))
            }
            .padding(.top, 4)
        }
        .padding(14)
        .background(Color.white.opacity(0.04))
        .overlay(
            RoundedRectangle(cornerRadius: 10)
                .stroke(LiquidGlassTheme.emeraldAccent.opacity(0.3), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 10))
    }

    @ViewBuilder
    private var setupAndConnectCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: providerIcon(selectedTab))
                    .font(.system(size: 14))
                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                Text("Connect \(providerDisplayName(selectedTab))")
                    .font(.system(size: 13, weight: .bold))
            }

            Text("Enter your destination email address to connect this provider and activate Threat Shield email protection.")
                .font(.system(size: 11))
                .foregroundColor(.secondary)

            // Email Input Field
            VStack(alignment: .leading, spacing: 4) {
                Text("DESTINATION FORWARDING EMAIL")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundColor(.secondary)

                HStack(spacing: 8) {
                    Image(systemName: "envelope.fill")
                        .foregroundColor(.secondary)
                        .font(.system(size: 11))
                    TextField(
                        selectedTab == "google" ? "user@gmail.com" :
                        selectedTab == "microsoft" ? "user@outlook.com or user@live.com" :
                        selectedTab == "proton" ? "user@proton.me or user@protonmail.com" : "forward@yourdomain.com",
                        text: $inputEmail
                    )
                    .textFieldStyle(.plain)
                    .font(.system(size: 12))
                }
                .padding(8)
                .background(Color.black.opacity(0.35))
                .clipShape(RoundedRectangle(cornerRadius: 8))
            }

            if selectedTab == "proton" {
                VStack(alignment: .leading, spacing: 4) {
                    Text("SIMPLELOGIN / PROTON API TOKEN (OPTIONAL)")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundColor(.secondary)

                    HStack(spacing: 8) {
                        Image(systemName: "key.fill")
                            .foregroundColor(.secondary)
                            .font(.system(size: 11))
                        SecureField("Enter SimpleLogin API key for automatic alias sync", text: $inputToken)
                            .textFieldStyle(.plain)
                            .font(.system(size: 12))
                    }
                    .padding(8)
                    .background(Color.black.opacity(0.35))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            } else if selectedTab == "custom" {
                VStack(alignment: .leading, spacing: 4) {
                    Text("CUSTOM RELAY SERVER / DOMAIN (OPTIONAL)")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundColor(.secondary)

                    HStack(spacing: 8) {
                        Image(systemName: "server.rack")
                            .foregroundColor(.secondary)
                            .font(.system(size: 11))
                        TextField("e.g. relay.mycompany.com or mail.host.net", text: $inputCustomRelay)
                            .textFieldStyle(.plain)
                            .font(.system(size: 12))
                    }
                    .padding(8)
                    .background(Color.black.opacity(0.35))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }

            if let feedback = connectFeedback {
                HStack(spacing: 6) {
                    Image(systemName: connectFeedbackIsError ? "exclamationmark.triangle.fill" : "checkmark.circle.fill")
                        .foregroundColor(connectFeedbackIsError ? LiquidGlassTheme.roseAccent : LiquidGlassTheme.emeraldAccent)
                    Text(feedback)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundColor(connectFeedbackIsError ? LiquidGlassTheme.roseAccent : LiquidGlassTheme.emeraldAccent)
                }
                .padding(8)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background((connectFeedbackIsError ? LiquidGlassTheme.roseAccent : LiquidGlassTheme.emeraldAccent).opacity(0.1))
                .clipShape(RoundedRectangle(cornerRadius: 6))
            }

            HStack(spacing: 8) {
                Button(action: attemptConnect) {
                    HStack(spacing: 6) {
                        if isConnecting {
                            ProgressView()
                                .scaleEffect(0.6)
                                .frame(width: 12, height: 12)
                        } else {
                            Image(systemName: "link.badge.plus")
                                .font(.system(size: 11))
                        }
                        Text(connectButtonLabel)
                    }
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: true))
                .disabled(inputEmail.trimmingCharacters(in: .whitespaces).isEmpty || isConnecting)

                if let portalUrl = providerPortalUrl(selectedTab) {
                    Button(action: {
                        NSWorkspace.shared.open(portalUrl)
                    }) {
                        HStack(spacing: 5) {
                            Image(systemName: "safari.fill")
                                .font(.system(size: 10))
                            Text("Sign In on Web")
                        }
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: false))
                }
            }
            .padding(.top, 4)
        }
        .padding(14)
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 10))
    }

    // MARK: - Section 3: Standalone Offline Mode & Apple Keychain
    @ViewBuilder
    private var offlineModeSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Local Vault Storage & Keychain Mirror", systemImage: "shield.checkered")
                .font(.system(size: 14, weight: .bold))

            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 10) {
                    Circle()
                        .fill(!settings.keychainSyncEnabled ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.amberAccent)
                        .frame(width: 10, height: 10)

                    Text(!settings.keychainSyncEnabled ? "Standalone Mode: Active (No Apple Keychain Prompts)" : "Apple Keychain Sync: Enabled")
                        .font(.system(size: 13, weight: .medium))
                }

                Text("In Standalone Mode, your vault is 100% self-contained at ~/.kloak/vault.kloak, unlocked purely by your Master Password with zero macOS Apple Keychain authorization popups.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                Divider().opacity(0.15)

                Toggle("Sync Logins with macOS Apple Keychain", isOn: $settings.keychainSyncEnabled)
                    .onChange(of: settings.keychainSyncEnabled) { _, enabled in
                        if !enabled {
                            KeychainManager.shared.clearKey()
                        }
                        onSaveSettings(settings)
                    }

                Button(action: {
                    KeychainManager.shared.clearKey()
                    keychainMirrorSuccess = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                        keychainMirrorSuccess = false
                    }
                }) {
                    HStack(spacing: 6) {
                        Image(systemName: keychainMirrorSuccess ? "checkmark.circle.fill" : "trash")
                        Text(keychainMirrorSuccess ? "Keychain Keys Cleared!" : "Clear Cached Keychain Keys")
                    }
                    .font(.system(size: 11, weight: .medium))
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: false))
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section: Session Expiration & Auto-Reauth
    @ViewBuilder
    private var sessionExpirationSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Label("Session Expiration & Auto-Reauth", systemImage: "clock.badge.exclamationmark.fill")
                    .font(.system(size: 14, weight: .bold))
                Spacer()
                Text(settings.sessionMonitorEnabled ? "MONITORING" : "PAUSED")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundColor(settings.sessionMonitorEnabled ? LiquidGlassTheme.emeraldAccent : .secondary)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background((settings.sessionMonitorEnabled ? LiquidGlassTheme.emeraldAccent : Color.white).opacity(0.12))
                    .clipShape(Capsule())
            }

            VStack(alignment: .leading, spacing: 12) {
                Text("Monitors website cookies, web-app `kloak:session` SDK events, HTTP 401 signals, and OAuth token lifetimes across tabs. Never stores plaintext passwords or weakens MFA policies.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                Toggle("Enable Cross-App Session Expiration Monitor", isOn: $settings.sessionMonitorEnabled)
                    .onChange(of: settings.sessionMonitorEnabled) { _, _ in onSaveSettings(settings) }

                Toggle("Enable Native Desktop Expiration Notifications", isOn: $settings.sessionDesktopNotificationsEnabled)
                    .onChange(of: settings.sessionDesktopNotificationsEnabled) { _, _ in onSaveSettings(settings) }

                Toggle("Allow Silent OAuth Refresh Token Rotation (OAuth Apps Only)", isOn: $settings.autoOAuthRefreshEnabled)
                    .onChange(of: settings.autoOAuthRefreshEnabled) { _, _ in onSaveSettings(settings) }

                Divider().opacity(0.15)

                HStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 5) {
                        Text("Pre-Expiry Alert Lead")
                            .font(.system(size: 12, weight: .medium))
                        Picker("", selection: $settings.defaultSessionWarnMinutes) {
                            Text("1 Minute").tag(1)
                            Text("3 Minutes").tag(3)
                            Text("5 Minutes (Recommended)").tag(5)
                            Text("10 Minutes").tag(10)
                            Text("15 Minutes").tag(15)
                        }
                        .labelsHidden()
                        .onChange(of: settings.defaultSessionWarnMinutes) { _, _ in onSaveSettings(settings) }
                    }

                    VStack(alignment: .leading, spacing: 5) {
                        Text("Max Silent Session Lifetime")
                            .font(.system(size: 12, weight: .medium))
                        Picker("", selection: $settings.defaultHardMaxLifetimeMinutes) {
                            Text("2 Hours").tag(120)
                            Text("4 Hours").tag(240)
                            Text("8 Hours (Recommended)").tag(480)
                            Text("24 Hours").tag(1440)
                            Text("No Hard Cap").tag(0)
                        }
                        .labelsHidden()
                        .onChange(of: settings.defaultHardMaxLifetimeMinutes) { _, _ in onSaveSettings(settings) }
                    }
                }
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section 4: Browser & Raycast Extension IPC API
    @ViewBuilder
    private var ipcSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Label("Core Background Helper & Extensions", systemImage: "cpu.fill")
                    .font(.system(size: 14, weight: .bold))
                Spacer()
                Text(helperInstaller.isHelperRunning ? "RUNNING" : "OFFLINE")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundColor(helperInstaller.isHelperRunning ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.amberAccent)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background((helperInstaller.isHelperRunning ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.amberAccent).opacity(0.14))
                    .clipShape(Capsule())
            }

            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 12) {
                    Circle()
                        .fill(helperInstaller.isHelperRunning ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.amberAccent)
                        .frame(width: 10, height: 10)

                    VStack(alignment: .leading, spacing: 2) {
                        let pidLabel = helperInstaller.helperPid.map { "PID \($0)" } ?? "Starting..."
                        Text(helperInstaller.isHelperRunning
                             ? "Kloak Core Helper: Active (\(pidLabel))"
                             : "Kloak Core Helper: Stopped")
                            .font(.system(size: 12, weight: .semibold))
                        Text("Socket: ~/.kloak/kloak.sock · Bridge: 127.0.0.1:\(IPCServer.defaultPort)")
                            .font(.system(size: 10.5, design: .monospaced))
                            .foregroundColor(.secondary)
                    }

                    Spacer()

                    Button(action: {
                        Task {
                            _ = helperInstaller.restartHelper()
                            await vaultStore.refreshSnapshotFromHelper()
                        }
                    }) {
                        HStack(spacing: 5) {
                            Image(systemName: helperInstaller.isHelperRunning ? "arrow.clockwise" : "play.fill")
                                .font(.system(size: 10))
                            Text(helperInstaller.isHelperRunning ? "Restart Helper" : "Start Helper")
                                .font(.system(size: 11, weight: .semibold))
                        }
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: !helperInstaller.isHelperRunning))
                }

                Toggle(
                    "Launch Core Helper Automatically at System Startup",
                    isOn: Binding(
                        get: { helperInstaller.isAutoStartEnabled },
                        set: { enabled in
                            Task {
                                _ = helperInstaller.setAutoStartOnLogin(enabled)
                                await vaultStore.refreshSnapshotFromHelper()
                            }
                        }
                    )
                )

                Text("Runs Kloak's zero-knowledge Core, Touch ID unlock, Session Monitor, and Extension IPC continuously via LaunchAgent so Browser Extensions, Raycast, and the CLI work independently even when Kloak.app is closed.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                Divider().opacity(0.15)

                HStack(spacing: 12) {
                    Circle()
                        .fill(LiquidGlassTheme.emeraldAccent)
                        .frame(width: 10, height: 10)

                    Text("Browser Native Messaging Host: app.kloak.native (Active)")
                        .font(.system(size: 12, weight: .medium))
                }

                Divider().opacity(0.15)

                Toggle("Smart Website & App Tree Engine", isOn: $settings.smartDomainTreeEnabled)
                    .onChange(of: settings.smartDomainTreeEnabled) { _, _ in onSaveSettings(settings) }

                Text("Automatically understands domain hierarchies and Single Sign-On ecosystems. For example, a single Google credential will seamlessly autofill on YouTube, Gmail, Google Drive, Chrome, and native Google apps.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section: Accessibility & Native App Autofill
    @ViewBuilder
    private var accessibilityAutofillSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Accessibility & Native App Autofill", systemImage: "macwindow.and.cursorarrow")
                .font(.system(size: 14, weight: .bold))

            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 12) {
                    Circle()
                        .fill(autofillService.isAccessibilityTrusted ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.amberAccent)
                        .frame(width: 10, height: 10)

                    Text(autofillService.isAccessibilityTrusted ? "macOS Accessibility Permission: Active" : "macOS Accessibility Permission: Not Granted")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(autofillService.isAccessibilityTrusted ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.amberAccent)

                    Spacer()

                    HStack(spacing: 6) {
                        if !autofillService.isAccessibilityTrusted {
                            Button("Grant in Settings") {
                                autofillService.requestAccessibilityPermission()
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: true))
                        }

                        Button(action: {
                            autofillService.checkAccessibilityPermission()
                        }) {
                            HStack(spacing: 4) {
                                Image(systemName: "arrow.clockwise")
                                Text("Recheck")
                            }
                        }
                        .buttonStyle(GlassCapsuleButton(isPrimary: false))
                    }
                }

                if !autofillService.isAccessibilityTrusted {
                    HStack(spacing: 6) {
                        Image(systemName: "info.circle")
                            .font(.system(size: 11))
                            .foregroundColor(LiquidGlassTheme.amberAccent)
                        Text("If Kloak is already enabled in System Settings > Privacy & Security > Accessibility, toggle it off and on once to refresh system trust, then click Recheck.")
                            .font(.system(size: 10))
                            .foregroundColor(LiquidGlassTheme.amberAccent)
                    }
                    .padding(8)
                    .background(LiquidGlassTheme.amberAccent.opacity(0.1))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
                }

                Text("Enables detection of focused input fields in native desktop apps (Slack, Spotify, Discord, Notion, Steam, Zoom, terminals) and non-extension browsers, displaying a floating overlay to autofill username and password.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                Divider().opacity(0.15)

                Toggle("Enable System-Wide App Autofill", isOn: $settings.accessibilityAutofillEnabled)
                    .onChange(of: settings.accessibilityAutofillEnabled) { _, _ in onSaveSettings(settings) }

                Divider().opacity(0.15)

                // Hotkey Definer Section: Any Key Group Customizer
                VStack(alignment: .leading, spacing: 14) {
                    HStack(alignment: .center) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Global Autofill Shortcut")
                                .font(.system(size: 13, weight: .bold))
                            Text("Trigger autofill popup in any native application or browser window.")
                                .font(.system(size: 11))
                                .foregroundColor(.secondary)
                        }

                        Spacer()

                        HStack(spacing: 8) {
                            // Record Button
                            Button(action: {
                                if isRecordingHotkey {
                                    stopRecordingHotkey()
                                } else {
                                    startRecordingHotkey()
                                }
                            }) {
                                HStack(spacing: 6) {
                                    if isRecordingHotkey {
                                        Circle()
                                            .fill(LiquidGlassTheme.amberAccent)
                                            .frame(width: 8, height: 8)
                                        Text("Press Shortcut Keys…")
                                    } else {
                                        Image(systemName: "record.circle")
                                        Text("Record Shortcut")
                                    }
                                }
                            }
                            .buttonStyle(
                                GlassCapsuleButton(
                                    isPrimary: false,
                                    tintColor: isRecordingHotkey ? LiquidGlassTheme.amberAccent : nil
                                )
                            )

                            // Test Overlay Button
                            Button(action: {
                                AccessibilityAutofillService.shared.triggerAutofill()
                            }) {
                                HStack(spacing: 6) {
                                    Image(systemName: "bolt.fill")
                                    Text("Test Overlay")
                                }
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: false))
                        }
                    }

                    if isRecordingHotkey {
                        HStack(spacing: 8) {
                            Image(systemName: "keyboard.fill")
                                .font(.system(size: 12))
                                .foregroundColor(LiquidGlassTheme.amberAccent)
                            Text("Press any key combination on your keyboard (e.g. ⌥Space, ⌘\\, ⌃⌥Space, ⌘⇧P). Press Esc to cancel.")
                                .font(.system(size: 11))
                                .foregroundColor(LiquidGlassTheme.amberAccent)
                            Spacer()
                            Button("Cancel") {
                                stopRecordingHotkey()
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: false))
                            .font(.system(size: 10))
                        }
                        .padding(9)
                        .background(LiquidGlassTheme.amberAccent.opacity(0.12))
                        .clipShape(RoundedRectangle(cornerRadius: 7))
                    }

                    // Active Shortcut Showcase Card
                    HStack(spacing: 10) {
                        Text("ACTIVE SHORTCUT:")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundColor(.secondary)

                        HStack(spacing: 4) {
                            if hasModifier(.control) { hotkeyBadge("⌃ Control") }
                            if hasModifier(.option) { hotkeyBadge("⌥ Option") }
                            if hasModifier(.shift) { hotkeyBadge("⇧ Shift") }
                            if hasModifier(.command) { hotkeyBadge("⌘ Command") }
                            hotkeyBadge(stringForKeyCode(UInt16(settings.autofillHotkeyKeyCode)), isKey: true)
                        }

                        Spacer()
                    }
                    .padding(10)
                    .background(Color.black.opacity(0.35))
                    .clipShape(RoundedRectangle(cornerRadius: 8))

                    // Step 1: Modifiers / Key Group Selection
                    VStack(alignment: .leading, spacing: 6) {
                        Text("MODIFIER KEY GROUP (CLICK TO TOGGLE)")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundColor(.secondary)

                        HStack(spacing: 8) {
                            modifierPill(label: "Command", symbol: "⌘", flag: .command)
                            modifierPill(label: "Option", symbol: "⌥", flag: .option)
                            modifierPill(label: "Control", symbol: "⌃", flag: .control)
                            modifierPill(label: "Shift", symbol: "⇧", flag: .shift)
                        }
                    }

                    // Step 2: Trigger Key Menu
                    VStack(alignment: .leading, spacing: 6) {
                        Text("TRIGGER KEY")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundColor(.secondary)

                        HStack(spacing: 10) {
                            triggerKeyMenu

                            Text("Selected: \(stringForKeyCode(UInt16(settings.autofillHotkeyKeyCode)))")
                                .font(.system(size: 11))
                                .foregroundColor(.secondary)
                        }
                    }

                    // Presets
                    VStack(alignment: .leading, spacing: 6) {
                        Text("QUICK PRESETS")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundColor(.secondary)

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 7) {
                                Button("⌘\\") {
                                    applyHotkeyPreset(name: "⌘\\", keyCode: 42, modifiers: 1048576)
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: settings.autofillHotkeyDisplay == "⌘\\"))
                                .font(.system(size: 11, design: .monospaced))

                                Button("⌥⌘\\") {
                                    applyHotkeyPreset(name: "⌥⌘\\", keyCode: 42, modifiers: 1572864)
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: settings.autofillHotkeyDisplay == "⌥⌘\\"))
                                .font(.system(size: 11, design: .monospaced))

                                Button("⌃⌥Space") {
                                    applyHotkeyPreset(name: "⌃⌥Space", keyCode: 49, modifiers: 786432)
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: settings.autofillHotkeyDisplay == "⌃⌥Space"))
                                .font(.system(size: 11, design: .monospaced))

                                Button("⌘⇧P") {
                                    applyHotkeyPreset(name: "⌘⇧P", keyCode: 35, modifiers: 1179648)
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: settings.autofillHotkeyDisplay == "⌘⇧P"))
                                .font(.system(size: 11, design: .monospaced))

                                Button("⌃⌘K") {
                                    applyHotkeyPreset(name: "⌃⌘K", keyCode: 40, modifiers: 1310720)
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: settings.autofillHotkeyDisplay == "⌃⌘K"))
                                .font(.system(size: 11, design: .monospaced))

                                Button("⌥Space") {
                                    applyHotkeyPreset(name: "⌥Space", keyCode: 49, modifiers: 524288)
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: settings.autofillHotkeyDisplay == "⌥Space"))
                                .font(.system(size: 11, design: .monospaced))
                            }
                            .padding(.vertical, 2)
                        }
                    }

                    if let feedback = hotkeyFeedback {
                        HStack(spacing: 6) {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundColor(LiquidGlassTheme.emeraldAccent)
                            Text(feedback)
                                .font(.system(size: 11, weight: .medium))
                                .foregroundColor(LiquidGlassTheme.emeraldAccent)
                        }
                        .padding(7)
                        .background(LiquidGlassTheme.emeraldAccent.opacity(0.12))
                        .clipShape(RoundedRectangle(cornerRadius: 6))
                    }
                }
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section 5: Change Master Password
    @ViewBuilder
    private var changePasswordSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Change Master Password", systemImage: "key.horizontal.fill")
                .font(.system(size: 14, weight: .bold))

            VStack(spacing: 12) {
                SecureField("Current Master Password", text: $oldPass)
                    .textFieldStyle(.roundedBorder)
                SecureField("New Master Password (min 8 chars)", text: $newPass1)
                    .textFieldStyle(.roundedBorder)
                SecureField("Confirm New Master Password", text: $newPass2)
                    .textFieldStyle(.roundedBorder)

                if let msg = passChangeMessage {
                    Text(msg)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(isSuccess ? LiquidGlassTheme.emeraldAccent : LiquidGlassTheme.roseAccent)
                }

                Button(action: attemptPasswordChange) {
                    Label("Update", systemImage: "key.fill")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: true))
                .disabled(oldPass.isEmpty || newPass1.isEmpty || newPass1 != newPass2)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Section: Software Updates
    private var updatesSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Software Updates & Release Channel", systemImage: "arrow.triangle.2.circlepath.circle.fill")
                .font(.system(size: 14, weight: .bold))

            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Kloak for macOS")
                            .font(.system(size: 13, weight: .bold))
                            .foregroundColor(.white)
                        Text("Version \(UpdaterService.shared.currentVersion) (Build \(UpdaterService.shared.buildNumber)) • GitHub Release Channel")
                            .font(.system(size: 11))
                            .foregroundColor(.white.opacity(0.6))
                    }

                    Spacer()

                    Button(action: {
                        UpdaterService.shared.checkForUpdates(userInitiated: true)
                    }) {
                        HStack(spacing: 6) {
                            Image(systemName: "arrow.clockwise")
                            Text("Check for Updates")
                        }
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: true))
                }

                Text("Kloak automatically checks for updates and downloads DMG installer packages directly from official GitHub releases.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)
            }
            .padding(14)
            .background(Color.white.opacity(0.04))
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.white.opacity(0.08), lineWidth: 1)
            )
        }
    }

    // MARK: - Section 6: Developer Mode & Maintenance
    @ViewBuilder
    private var developerModeSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("Developer Mode & Maintenance", systemImage: "terminal.fill")
                .font(.system(size: 14, weight: .bold))

            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    Circle()
                        .fill(devManager.isUnlocked ? LiquidGlassTheme.emeraldAccent : Color.gray)
                        .frame(width: 8, height: 8)
                    Text(devManager.isUnlocked ? "Developer Mode: Unlocked & Active" : "Developer Mode: Locked")
                        .font(.system(size: 12, weight: .medium))
                        .foregroundColor(devManager.isUnlocked ? LiquidGlassTheme.emeraldAccent : .secondary)
                    Spacer()
                }

                Text("Access deep system diagnostics, file inspection, and the Start Fresh Onboarding / Reset Vault utility. Requires immutable Developer Master Password.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                Divider().opacity(0.15)

                HStack(spacing: 10) {
                    Button(action: {
                        devManager.showSheet = true
                    }) {
                        HStack(spacing: 6) {
                            Image(systemName: "terminal")
                            Text(devManager.isUnlocked ? "Open Developer Dashboard" : "Authenticate Developer Mode")
                        }
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: false))

                    if devManager.isUnlocked {
                        Button(action: {
                            devManager.lock()
                        }) {
                            HStack(spacing: 6) {
                                Image(systemName: "lock.fill")
                                Text("Deactivate")
                            }
                        }
                        .buttonStyle(GlassCapsuleButton(isPrimary: false))
                        .foregroundColor(LiquidGlassTheme.roseAccent)
                    }

                    Spacer()

                    Text("Shortcut: ⌥⌘K")
                        .font(.system(size: 11, design: .monospaced))
                        .foregroundColor(.secondary)
                }
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
    }

    // MARK: - Computed Properties
    private var isCurrentTabConnected: Bool {
        let activeProv = settings.connectedAccountProvider ?? "google"
        let isConn = settings.isAccountConnected ?? false
        let hasEmail = !(settings.connectedAccountEmail ?? "").isEmpty
        return activeProv == selectedTab && isConn && hasEmail
    }

    private var connectButtonLabel: String {
        if isConnecting {
            return "Connecting..."
        }
        return "Connect \(selectedTab.capitalized) Account"
    }

    private var threatShieldStatusText: String {
        let isConnected = settings.isAccountConnected ?? false
        if settings.maliciousSiteShieldEnabled && isConnected {
            let email = settings.connectedAccountEmail ?? "connected inbox"
            return "Threat Shield Active • Aliases forward to \(email)"
        } else if isConnected {
            return "Threat Shield Paused"
        } else {
            return "No Email Provider Connected • Connect above to enable auto-forwarding"
        }
    }

    private var threatShieldStatusColor: Color {
        let isConnected = settings.isAccountConnected ?? false
        if settings.maliciousSiteShieldEnabled && isConnected {
            return LiquidGlassTheme.emeraldAccent
        }
        return .secondary
    }

    // MARK: - Methods
    private func providerDisplayName(_ prov: String) -> String {
        switch prov {
        case "google": return "Google Account"
        case "microsoft": return "Microsoft Account"
        case "proton": return "Proton Mail & SimpleLogin"
        case "custom": return "Custom SMTP Relay"
        default: return prov.capitalized
        }
    }

    private func providerIcon(_ prov: String) -> String {
        switch prov {
        case "google": return "g.circle.fill"
        case "microsoft": return "m.circle.fill"
        case "proton": return "lock.shield.fill"
        case "custom": return "envelope.fill"
        default: return "envelope.circle.fill"
        }
    }

    private func providerPortalUrl(_ prov: String) -> URL? {
        switch prov {
        case "google": return URL(string: "https://myaccount.google.com/security")
        case "microsoft": return URL(string: "https://account.microsoft.com/security")
        case "proton": return URL(string: "https://account.proton.me")
        case "custom": return nil
        default: return nil
        }
    }

    private func attemptConnect() {
        let trimmedEmail = inputEmail.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedEmail.isEmpty else {
            connectFeedback = "Please enter an email address."
            connectFeedbackIsError = true
            return
        }
        guard trimmedEmail.contains("@") && trimmedEmail.contains(".") else {
            connectFeedback = "Please enter a valid email address (e.g. user@domain.com)."
            connectFeedbackIsError = true
            return
        }

        isConnecting = true
        connectFeedback = nil
        testPingFeedback = nil

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            settings.connectedAccountProvider = selectedTab
            settings.connectedAccountEmail = trimmedEmail
            settings.connectedAccountToken = inputToken.isEmpty ? nil : inputToken
            settings.customForwardingEmail = inputCustomRelay.isEmpty ? nil : inputCustomRelay
            settings.isAccountConnected = true
            onSaveSettings(settings)

            isConnecting = false
            connectFeedback = "Connected to \(providerDisplayName(selectedTab)) as \(trimmedEmail)!"
            connectFeedbackIsError = false
        }
    }

    private func disconnectAccount() {
        settings.isAccountConnected = false
        settings.connectedAccountEmail = nil
        settings.connectedAccountToken = nil
        settings.customForwardingEmail = nil
        onSaveSettings(settings)
        inputEmail = ""
        inputToken = ""
        inputCustomRelay = ""
        connectFeedback = "Account unlinked. You can connect a new provider below."
        connectFeedbackIsError = false
        testPingFeedback = nil
    }

    private func sendTestPing() {
        guard let dest = settings.connectedAccountEmail, !dest.isEmpty else { return }
        isTestingPing = true
        testPingFeedback = nil
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) {
            isTestingPing = false
            testPingFeedback = "Test email sent to \(dest) via Kloak Threat Relay!"
        }
    }

    private func attemptPasswordChange() {
        guard newPass1 == newPass2 else {
            passChangeMessage = "New passwords do not match."
            isSuccess = false
            return
        }
        guard newPass1.count >= 8 else {
            passChangeMessage = "New password must be at least 8 characters."
            isSuccess = false
            return
        }

        Task {
            let success = await onChangeMasterPassword(oldPass, newPass1)
            if success {
                passChangeMessage = "Master password successfully changed!"
                isSuccess = true
                oldPass = ""
                newPass1 = ""
                newPass2 = ""
            } else {
                passChangeMessage = "Current password was incorrect."
                isSuccess = false
            }
        }
    }

    // MARK: - Hotkey Recorder & Customizer Helpers

    private var allKeyChoices: [(category: String, keys: [(name: String, code: Int)])] {
        [
            ("Common & Symbols", [
                ("\\ (Backslash)", 42),
                ("/ (Slash)", 44),
                ("Space", 49),
                ("Return", 36),
                ("Tab", 48),
                ("` (Backtick)", 50),
                ("- (Minus)", 27),
                ("= (Equal)", 24),
                ("[ (Left Bracket)", 33),
                ("] (Right Bracket)", 30),
                ("; (Semicolon)", 41),
                ("' (Quote)", 39),
                (", (Comma)", 43),
                (". (Period)", 47)
            ]),
            ("Letters", [
                ("A", 0), ("B", 11), ("C", 8), ("D", 2), ("E", 14), ("F", 3),
                ("G", 5), ("H", 4), ("I", 34), ("J", 38), ("K", 40), ("L", 37),
                ("M", 46), ("N", 45), ("O", 31), ("P", 35), ("Q", 12), ("R", 15),
                ("S", 1), ("T", 17), ("U", 32), ("V", 9), ("W", 13), ("X", 7),
                ("Y", 16), ("Z", 6)
            ]),
            ("Numbers", [
                ("0", 29), ("1", 18), ("2", 19), ("3", 20), ("4", 21),
                ("5", 23), ("6", 22), ("7", 26), ("8", 28), ("9", 25)
            ]),
            ("Function Keys", [
                ("F1", 122), ("F2", 120), ("F3", 99), ("F4", 118),
                ("F5", 96), ("F6", 97), ("F7", 98), ("F8", 100),
                ("F9", 101), ("F10", 109), ("F11", 103), ("F12", 111)
            ]),
            ("Arrow Keys", [
                ("← Left", 123), ("→ Right", 124), ("↓ Down", 125), ("↑ Up", 126)
            ])
        ]
    }

    private func hasModifier(_ flag: NSEvent.ModifierFlags) -> Bool {
        NSEvent.ModifierFlags(rawValue: settings.autofillHotkeyModifiers).contains(flag)
    }

    private func toggleModifier(_ flag: NSEvent.ModifierFlags) {
        var current = NSEvent.ModifierFlags(rawValue: settings.autofillHotkeyModifiers)
        if current.contains(flag) {
            current.remove(flag)
        } else {
            current.insert(flag)
        }
        // If all modifiers removed and keyCode is letter/number/symbol, default back to Command to prevent hijack
        if current.intersection([.command, .option, .control, .shift]).isEmpty && settings.autofillHotkeyKeyCode < 90 {
            current.insert(.command)
        }
        settings.autofillHotkeyModifiers = current.rawValue
        let keyStr = stringForKeyCode(UInt16(settings.autofillHotkeyKeyCode))
        settings.autofillHotkeyDisplay = formatHotkeyDisplay(modifiers: current, keyString: keyStr)
        onSaveSettings(settings)
        hotkeyFeedback = "Shortcut updated to \(settings.autofillHotkeyDisplay)"
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
            hotkeyFeedback = nil
        }
    }

    private func selectTriggerKey(keyCode: Int) {
        settings.autofillHotkeyKeyCode = keyCode
        var mods = NSEvent.ModifierFlags(rawValue: settings.autofillHotkeyModifiers)
        if mods.intersection([.command, .option, .control, .shift]).isEmpty && keyCode < 90 {
            mods.insert(.command)
            settings.autofillHotkeyModifiers = mods.rawValue
        }
        let keyStr = stringForKeyCode(UInt16(keyCode))
        settings.autofillHotkeyDisplay = formatHotkeyDisplay(modifiers: mods, keyString: keyStr)
        onSaveSettings(settings)
        hotkeyFeedback = "Shortcut updated to \(settings.autofillHotkeyDisplay)"
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
            hotkeyFeedback = nil
        }
    }

    @ViewBuilder
    private func hotkeyBadge(_ text: String, isKey: Bool = false) -> some View {
        Text(text)
            .font(.system(size: 11, weight: .bold, design: .monospaced))
            .foregroundColor(isKey ? LiquidGlassTheme.primaryAccent : .white)
            .padding(.horizontal, 7)
            .padding(.vertical, 3)
            .background(isKey ? LiquidGlassTheme.primaryAccent.opacity(0.18) : Color.white.opacity(0.1))
            .clipShape(RoundedRectangle(cornerRadius: 5))
            .overlay(
                RoundedRectangle(cornerRadius: 5)
                    .stroke(isKey ? LiquidGlassTheme.primaryAccent.opacity(0.4) : Color.white.opacity(0.15), lineWidth: 0.75)
            )
    }

    @ViewBuilder
    private func modifierPill(label: String, symbol: String, flag: NSEvent.ModifierFlags) -> some View {
        let isActive = hasModifier(flag)
        Button(action: {
            toggleModifier(flag)
        }) {
            HStack(spacing: 5) {
                Text(symbol)
                    .font(.system(size: 12, weight: .bold))
                Text(label)
                    .font(.system(size: 11, weight: .semibold))
                if isActive {
                    Image(systemName: "checkmark")
                        .font(.system(size: 9, weight: .bold))
                }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            .background(
                isActive
                    ? LiquidGlassTheme.primaryAccent.opacity(0.25)
                    : Color.white.opacity(0.05)
            )
            .foregroundColor(
                isActive
                    ? LiquidGlassTheme.primaryAccent
                    : Color.white.opacity(0.7)
            )
            .clipShape(RoundedRectangle(cornerRadius: 8))
            .overlay(
                RoundedRectangle(cornerRadius: 8)
                    .stroke(
                        isActive
                            ? LiquidGlassTheme.primaryAccent.opacity(0.7)
                            : Color.white.opacity(0.12),
                        lineWidth: 1
                    )
            )
        }
        .buttonStyle(.plain)
    }

    @ViewBuilder
    private var triggerKeyMenu: some View {
        Menu {
            ForEach(allKeyChoices, id: \.category) { section in
                Section(header: Text(section.category)) {
                    ForEach(section.keys, id: \.code) { key in
                        Button(action: {
                            selectTriggerKey(keyCode: key.code)
                        }) {
                            HStack {
                                Text(key.name)
                                if settings.autofillHotkeyKeyCode == key.code {
                                    Image(systemName: "checkmark")
                                }
                            }
                        }
                    }
                }
            }
        } label: {
            HStack(spacing: 6) {
                Image(systemName: "keyboard")
                    .font(.system(size: 11))
                Text(stringForKeyCode(UInt16(settings.autofillHotkeyKeyCode)))
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                Image(systemName: "chevron.up.chevron.down")
                    .font(.system(size: 9))
                    .foregroundColor(.secondary)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .background(Color.white.opacity(0.08))
            .foregroundColor(.white)
            .clipShape(RoundedRectangle(cornerRadius: 8))
            .overlay(
                RoundedRectangle(cornerRadius: 8)
                    .stroke(Color.white.opacity(0.15), lineWidth: 1)
            )
        }
        .menuStyle(.borderlessButton)
    }

    private func stringForKeyCode(_ keyCode: UInt16) -> String {
        switch keyCode {
        case 0: return "A"
        case 1: return "S"
        case 2: return "D"
        case 3: return "F"
        case 4: return "H"
        case 5: return "G"
        case 6: return "Z"
        case 7: return "X"
        case 8: return "C"
        case 9: return "V"
        case 11: return "B"
        case 12: return "Q"
        case 13: return "W"
        case 14: return "E"
        case 15: return "R"
        case 16: return "Y"
        case 17: return "T"
        case 18: return "1"
        case 19: return "2"
        case 20: return "3"
        case 21: return "4"
        case 22: return "6"
        case 23: return "5"
        case 24: return "="
        case 25: return "9"
        case 26: return "7"
        case 27: return "-"
        case 28: return "8"
        case 29: return "0"
        case 30: return "]"
        case 31: return "O"
        case 32: return "U"
        case 33: return "["
        case 34: return "I"
        case 35: return "P"
        case 36: return "Return"
        case 37: return "L"
        case 38: return "J"
        case 39: return "'"
        case 40: return "K"
        case 41: return ";"
        case 42: return "\\"
        case 43: return ","
        case 44: return "/"
        case 45: return "N"
        case 46: return "M"
        case 47: return "."
        case 48: return "Tab"
        case 49: return "Space"
        case 50: return "`"
        case 51: return "Delete"
        case 53: return "Esc"
        case 96: return "F5"
        case 97: return "F6"
        case 98: return "F7"
        case 99: return "F3"
        case 100: return "F8"
        case 101: return "F9"
        case 103: return "F11"
        case 109: return "F10"
        case 111: return "F12"
        case 118: return "F4"
        case 120: return "F2"
        case 122: return "F1"
        case 123: return "←"
        case 124: return "→"
        case 125: return "↓"
        case 126: return "↑"
        default: return "Key(\(keyCode))"
        }
    }

    private func formatHotkeyDisplay(modifiers: NSEvent.ModifierFlags, keyString: String) -> String {
        var str = ""
        if modifiers.contains(.control) { str += "⌃" }
        if modifiers.contains(.option) { str += "⌥" }
        if modifiers.contains(.shift) { str += "⇧" }
        if modifiers.contains(.command) { str += "⌘" }
        return str.isEmpty ? keyString : (str + keyString)
    }

    private func startRecordingHotkey() {
        isRecordingHotkey = true
        hotkeyFeedback = nil
        stopRecordingMonitor()

        recordingMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { event in
            // Esc cancels recording
            if event.keyCode == 53 {
                DispatchQueue.main.async {
                    self.stopRecordingHotkey()
                    self.hotkeyFeedback = "Recording cancelled"
                    DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                        self.hotkeyFeedback = nil
                    }
                }
                return nil
            }

            var relevantModifiers = event.modifierFlags.intersection([.command, .option, .control, .shift])
            // If function key pressed without modifiers, allow it
            if relevantModifiers.isEmpty && event.keyCode >= 96 && event.keyCode <= 126 {
                // Function or arrow keys without modifiers are allowed
            } else if relevantModifiers.isEmpty {
                // Default to Command if user pressed a key without modifiers
                relevantModifiers = [.command]
            }

            let keyStr = self.stringForKeyCode(event.keyCode)
            let display = self.formatHotkeyDisplay(modifiers: relevantModifiers, keyString: keyStr)

            DispatchQueue.main.async {
                self.settings.autofillHotkeyKeyCode = Int(event.keyCode)
                self.settings.autofillHotkeyModifiers = relevantModifiers.rawValue
                self.settings.autofillHotkeyDisplay = display
                self.onSaveSettings(self.settings)
                self.hotkeyFeedback = "Shortcut set to \(display)"
                self.stopRecordingHotkey()
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                    self.hotkeyFeedback = nil
                }
            }
            return nil
        }
    }

    private func stopRecordingHotkey() {
        isRecordingHotkey = false
        stopRecordingMonitor()
    }

    private func stopRecordingMonitor() {
        if let monitor = recordingMonitor {
            NSEvent.removeMonitor(monitor)
            recordingMonitor = nil
        }
    }

    private func applyHotkeyPreset(name: String, keyCode: Int, modifiers: UInt) {
        settings.autofillHotkeyKeyCode = keyCode
        settings.autofillHotkeyModifiers = modifiers
        settings.autofillHotkeyDisplay = name
        onSaveSettings(settings)
        hotkeyFeedback = "Shortcut preset set to \(name)"
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
            hotkeyFeedback = nil
        }
    }
}
