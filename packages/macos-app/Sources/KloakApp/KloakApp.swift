import SwiftUI
import AppKit
import Combine

public final class AppDelegate: NSObject, NSApplicationDelegate {
    private var userActivityEventMonitor: Any? = nil
    private var statusItem: NSStatusItem? = nil
    private var vaultStatusCancellable: AnyCancellable? = nil

    public func applicationDidFinishLaunching(_ notification: Notification) {
        NSWindow.allowsAutomaticWindowTabbing = false
        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)

        // Set application icon for Dock and App Switcher from compiled AppIcon
        if let iconUrl = Bundle.main.url(forResource: "AppIcon", withExtension: "icns"),
           let iconImg = NSImage(contentsOf: iconUrl) {
            NSApp.applicationIconImage = iconImg
        }

        // Start system-wide accessibility autofill service & hotkey monitor
        AccessibilityAutofillService.shared.start()
        if !VaultStore.shared.isClientMode {
            LanSyncService.shared.startServer()
        }
        setupStatusBarItem()

        // Relay remote autofill requests triggered by external clients through KloakHelper
        DistributedNotificationCenter.default().addObserver(
            forName: IPCServer.distributedAutofillNotification,
            object: nil,
            queue: .main
        ) { notification in
            let itemId = notification.userInfo?["itemId"] as? String ?? ""
            let modeStr = notification.userInfo?["mode"] as? String ?? "all"
            Task { @MainActor in
                let store = VaultStore.shared
                guard store.isUnlocked, let item = store.items.first(where: { $0.id == itemId }) else { return }
                let mode: AutofillMode
                switch modeStr {
                case "usernameOnly": mode = .usernameOnly
                case "passwordOnly": mode = .passwordOnly
                case "totpOnly": mode = .totpOnly
                default: mode = .all
                }
                AccessibilityAutofillService.shared.performAutofill(item: item, mode: mode)
            }
        }

        // Monitor user activity across mouse clicks, keyboard presses, and scrolling to ensure
        // auto-lock only activates after true inactivity, never while using the app
        userActivityEventMonitor = NSEvent.addLocalMonitorForEvents(
            matching: [.leftMouseDown, .rightMouseDown, .otherMouseDown, .keyDown, .scrollWheel]
        ) { event in
            Task { @MainActor in
                VaultStore.shared.recordUserActivity()
            }
            return event
        }

        NotificationCenter.default.addObserver(
            forName: NSApplication.didBecomeActiveNotification,
            object: nil,
            queue: .main
        ) { _ in
            Task { @MainActor in
                VaultStore.shared.recordUserActivity()
                if VaultStore.shared.isClientMode {
                    let migrated = ICloudSyncService.shared.ensureLocalRegularVaultFile()
                    let pulled = ICloudSyncService.shared.pullCloudVaultToLocalIfNewer()
                    if migrated || pulled {
                        if VaultStore.shared.isUnlocked {
                            _ = await VaultStore.shared.reloadFromDiskIfUnlocked()
                        } else {
                            await VaultStore.shared.refreshSnapshotFromHelper()
                        }
                    }
                }
            }
        }

        NotificationCenter.default.addObserver(
            forName: NSWindow.didBecomeKeyNotification,
            object: nil,
            queue: .main
        ) { _ in
            Task { @MainActor in
                VaultStore.shared.recordUserActivity()
            }
        }

        sanitizeTabOverview()

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
            self.sanitizeTabOverview()
            if let window = NSApp.windows.first(where: {
                !($0 is NSPanel) &&
                $0.canBecomeMain &&
                !$0.className.contains("StatusBar") &&
                !$0.className.contains("MenuBar")
            }) {
                window.tabbingMode = .disallowed
                window.makeKeyAndOrderFront(nil)
            }
        }
    }

    @MainActor
    private func setupStatusBarItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let button = item.button {
            button.image = KloakLogoView.menuBarTemplateImage(isUnlocked: VaultStore.shared.isUnlocked)
            button.toolTip = "Kloak Quick Autofill"
            button.setAccessibilityLabel("Kloak")
            button.target = self
            button.action = #selector(handleStatusItemClick(_:))
            button.sendAction(on: [.leftMouseDown, .rightMouseDown])
        }
        self.statusItem = item

        AccessibilityAutofillService.shared.menuBarAnchorProvider = { [weak self] in
            MainActor.assumeIsolated {
                self?.menuBarButtonScreenRect()
            }
        }

        self.vaultStatusCancellable = VaultStore.shared.$isUnlocked
            .receive(on: RunLoop.main)
            .sink { [weak self] isUnlocked in
                self?.statusItem?.button?.image = KloakLogoView.menuBarTemplateImage(isUnlocked: isUnlocked)
            }
    }

    @MainActor
    private func menuBarButtonScreenRect() -> NSRect? {
        guard let button = statusItem?.button, let buttonWindow = button.window else { return nil }
        let rectInWindow = button.convert(button.bounds, to: nil)
        return buttonWindow.convertToScreen(rectInWindow)
    }

    @MainActor
    @objc private func handleStatusItemClick(_ sender: Any?) {
        AccessibilityAutofillService.shared.toggleFromMenuBar(anchorRect: menuBarButtonScreenRect())
    }

    private func sanitizeTabOverview() {
        NSWindow.allowsAutomaticWindowTabbing = false
        for window in NSApp.windows {
            window.tabbingMode = .disallowed
        }

        guard let mainMenu = NSApp.mainMenu else { return }
        for item in mainMenu.items {
            if let submenu = item.submenu {
                for subitem in submenu.items {
                    let selName = NSStringFromSelector(subitem.action ?? Selector(""))
                    let titleLower = subitem.title.lowercased()
                    if selName.localizedCaseInsensitiveContains("taboverview") ||
                       titleLower.contains("show all tabs") ||
                       titleLower.contains("show tab overview") ||
                       (subitem.keyEquivalent == "\\" && subitem.keyEquivalentModifierMask.contains([.command, .option])) {
                        subitem.action = nil
                        subitem.keyEquivalent = ""
                        submenu.removeItem(subitem)
                    }
                }
            }
        }
    }

    public func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return false
    }

    public func applicationWillTerminate(_ notification: Notification) {
        // Disconnect UI subscription only; KloakHelper remains running for Browser Extension & CLI.
        HelperClient.shared.stopSubscription()
    }

    public func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag {
            let mainCandidates = sender.windows.filter {
                !($0 is NSPanel) &&
                $0.canBecomeMain &&
                !$0.className.contains("StatusBar") &&
                !$0.className.contains("MenuBar")
            }
            if let window = mainCandidates.first(where: { $0.canBecomeKey }) ?? mainCandidates.first {
                window.tabbingMode = .disallowed
                window.makeKeyAndOrderFront(nil)
            }
        }
        return true
    }
}

@main
public struct KloakApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @StateObject private var vaultStore = VaultStore.shared
    @ObservedObject private var devModeManager = DevModeManager.shared

    public init() {
        NSWindow.allowsAutomaticWindowTabbing = false
        VaultStore.shared.enableHelperClientMode()
    }

    public var body: some Scene {
        WindowGroup {
            Group {
                if !vaultStore.hasVault {
                    SetupView()
                        .onAppear {
                            WindowSizeManager.shared.resize(to: .setup)
                        }
                } else if vaultStore.isUnlocked {
                    VaultMainView(
                        isUnlocked: $vaultStore.isUnlocked,
                        items: $vaultStore.items,
                        folders: $vaultStore.folders,
                        settings: $vaultStore.settings,
                        onLock: {
                            vaultStore.lock()
                        },
                        onSaveItem: { updatedItem in
                            vaultStore.saveItem(updatedItem)
                        },
                        onDeleteItem: { id in
                            vaultStore.deleteItem(id: id)
                        },
                        onSaveSettings: { newSettings in
                            vaultStore.updateSettings(newSettings)
                        },
                        onImport: { content, format in
                            let (items, _) = KeychainManager.shared.importFromContent(content, filename: nil, provider: nil)
                            if !items.isEmpty {
                                return vaultStore.bulkImport(items)
                            }
                            let parsedItems = parseImportContent(content, format: format)
                            return vaultStore.bulkImport(parsedItems)
                        },
                        onExport: { format, password in
                            return vaultStore.exportVault(format: format, password: password)
                        },
                        onChangeMasterPassword: { oldP, newP in
                            await vaultStore.changeMasterPassword(oldPassword: oldP, newPassword: newP)
                        }
                    )
                    .onAppear {
                        WindowSizeManager.shared.resize(to: .vaultItems)
                    }
                } else {
                    UnlockView(
                        isUnlocked: $vaultStore.isUnlocked,
                        onUnlock: { password in
                            await vaultStore.unlock(password: password)
                        },
                        onBiometricUnlock: {
                            await vaultStore.unlockWithBiometrics()
                        }
                    )
                    .onAppear {
                        WindowSizeManager.shared.resize(to: .unlock)
                    }
                }
            }
            .onChange(of: vaultStore.isUnlocked) { _, isUnlocked in
                if !isUnlocked {
                    WindowSizeManager.shared.resize(to: .unlock)
                } else {
                    WindowSizeManager.shared.resize(to: .vaultItems)
                }
            }
            .onOpenURL { url in
                OAuthManager.shared.handleIncomingURL(url)
            }
            .sheet(isPresented: $devModeManager.showSheet) {
                DevModeSheet()
            }
            .frame(minWidth: 420, minHeight: 480)
            .tint(LiquidGlassTheme.primaryAccent)
            .background(.ultraThinMaterial)
            .background(
                WindowAccessor { window in
                    WindowSizeManager.shared.registerWindow(window)
                }
            )
        }
        .windowStyle(.hiddenTitleBar)
        .windowToolbarStyle(.unified)
        .commands {
            CommandGroup(replacing: .appInfo) {
                Button("About Kloak") {
                    NSApp.orderFrontStandardAboutPanel(nil)
                }
                Button("Check for Updates…") {
                    UpdaterService.shared.checkForUpdates(userInitiated: true)
                }
            }
            CommandGroup(after: .appInfo) {
                Button("Developer Mode...") {
                    devModeManager.showSheet = true
                }
                .keyboardShortcut("k", modifiers: [.command, .option])
            }
            CommandGroup(after: .windowSize) {
                Button("Auto-Fit Window Size") {
                    if !vaultStore.isUnlocked {
                        WindowSizeManager.shared.resize(to: .unlock)
                    } else {
                        WindowSizeManager.shared.resize(to: .vaultItems)
                    }
                }
                .keyboardShortcut("0", modifiers: [.command, .option])
            }
            CommandGroup(replacing: .pasteboard) {
                Button("Cut") {
                    NSApp.sendAction(#selector(NSText.cut(_:)), to: nil, from: nil)
                }
                .keyboardShortcut("x", modifiers: .command)

                Button("Copy") {
                    NSApp.sendAction(#selector(NSText.copy(_:)), to: nil, from: nil)
                }
                .keyboardShortcut("c", modifiers: .command)

                Button("Paste") {
                    NSApp.sendAction(#selector(NSText.paste(_:)), to: nil, from: nil)
                }
                .keyboardShortcut("v", modifiers: .command)

                Button("Select All") {
                    NSApp.sendAction(#selector(NSText.selectAll(_:)), to: nil, from: nil)
                }
                .keyboardShortcut("a", modifiers: .command)

                Divider()

                Button("Autofill in Active App") {
                    AccessibilityAutofillService.shared.triggerAutofill()
                }
            }
            CommandGroup(replacing: .undoRedo) {
                Button("Undo") {
                    NSApp.sendAction(Selector(("undo:")), to: nil, from: nil)
                }
                .keyboardShortcut("z", modifiers: .command)

                Button("Redo") {
                    NSApp.sendAction(Selector(("redo:")), to: nil, from: nil)
                }
                .keyboardShortcut("z", modifiers: [.command, .shift])
            }
        }
    }
}

/// Lightweight CSV/text parser for file imports.
/// Handles the most common export formats from major password managers.
private func parseImportContent(_ content: String, format: String) -> [VaultItem] {
    var results: [VaultItem] = []
    let trimmed = content.trimmingCharacters(in: .whitespacesAndNewlines)

    // Try JSON first
    if trimmed.hasPrefix("{") || trimmed.hasPrefix("[") {
        if let data = trimmed.data(using: .utf8),
           let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let jsonItems = json["items"] as? [[String: Any]] {
            for entry in jsonItems {
                let name = entry["name"] as? String ?? ""
                var username = ""
                var password = ""
                var urls: [String] = []
                var totp: String? = nil
                let notes = entry["notes"] as? String

                if let login = entry["login"] as? [String: Any] {
                    username = login["username"] as? String ?? ""
                    password = login["password"] as? String ?? ""
                    totp = login["totp"] as? String
                    if let uriList = login["uris"] as? [[String: Any]] {
                        urls = uriList.compactMap { $0["uri"] as? String }
                    }
                }

                let itemType: ItemType
                if let typeNum = entry["type"] as? Int {
                    itemType = typeNum == 2 ? .secureNote : typeNum == 3 ? .card : .login
                } else {
                    itemType = .login
                }

                results.append(VaultItem(
                    type: itemType,
                    title: name.isEmpty ? "Imported Item" : name,
                    username: username.isEmpty ? nil : username,
                    password: password.isEmpty ? nil : password,
                    urls: urls,
                    notes: notes,
                    totpSecret: totp,
                    tags: []
                ))
            }
            return results
        }
    }

    // CSV parsing
    let lines = trimmed.components(separatedBy: .newlines)
    guard lines.count > 1 else { return results }

    let headers = parseCSVRow(lines[0])
    let headerLower = headers.map { $0.lowercased().trimmingCharacters(in: .whitespaces) }

    // Find column indices by matching common header names
    let titleIdx = headerLower.firstIndex(where: { ["title", "name", "entry"].contains($0) })
    let urlIdx = headerLower.firstIndex(where: { ["url", "login_uri", "website", "domain"].contains($0) })
    let userIdx = headerLower.firstIndex(where: { ["username", "login_username", "user name", "email"].contains($0) })
    let passIdx = headerLower.firstIndex(where: { ["password", "login_password"].contains($0) })
    let notesIdx = headerLower.firstIndex(where: { ["notes", "extra", "comments", "note"].contains($0) })
    let totpIdx = headerLower.firstIndex(where: { ["totp", "login_totp", "otpauth", "otp", "otpsecret"].contains($0) })

    for i in 1..<lines.count {
        let line = lines[i].trimmingCharacters(in: .whitespacesAndNewlines)
        if line.isEmpty { continue }

        let cols = parseCSVRow(line)

        let title = safeCol(cols, titleIdx) ?? safeCol(cols, urlIdx) ?? "Imported Item"
        let url = safeCol(cols, urlIdx)
        let user = safeCol(cols, userIdx)
        let pass = safeCol(cols, passIdx)
        let note = safeCol(cols, notesIdx)
        var totpSecret: String? = nil

        if let raw = safeCol(cols, totpIdx), !raw.isEmpty {
            // Extract secret from otpauth:// URI if present
            if raw.lowercased().hasPrefix("otpauth://") {
                if let urlComp = URLComponents(string: raw),
                   let secretParam = urlComp.queryItems?.first(where: { $0.name == "secret" })?.value {
                    totpSecret = secretParam
                }
            } else {
                totpSecret = raw
            }
        }

        if (user != nil && !user!.isEmpty) || (pass != nil && !pass!.isEmpty) || !title.isEmpty {
            results.append(VaultItem(
                type: .login,
                title: title,
                username: user,
                password: pass,
                urls: url != nil && !url!.isEmpty ? [url!] : [],
                notes: note,
                totpSecret: totpSecret,
                tags: []
            ))
        }
    }

    return results
}

/// Parse a single CSV row, respecting quoted fields with commas inside.
private func parseCSVRow(_ row: String) -> [String] {
    var fields: [String] = []
    var current = ""
    var inQuotes = false

    for ch in row {
        if ch == "\"" {
            inQuotes.toggle()
        } else if ch == "," && !inQuotes {
            fields.append(current)
            current = ""
        } else {
            current.append(ch)
        }
    }
    fields.append(current)
    return fields
}

private func safeCol(_ cols: [String], _ idx: Int?) -> String? {
    guard let i = idx, i < cols.count else { return nil }
    let val = cols[i].trimmingCharacters(in: .whitespaces)
    return val.isEmpty ? nil : val
}

struct WindowAccessor: NSViewRepresentable {
    let callback: (NSWindow) -> Void

    func makeNSView(context: Context) -> NSView {
        let view = NSView()
        DispatchQueue.main.async {
            if let window = view.window {
                window.tabbingMode = .disallowed
                callback(window)
            }
        }
        return view
    }

    func updateNSView(_ nsView: NSView, context: Context) {
        DispatchQueue.main.async {
            if let window = nsView.window {
                window.tabbingMode = .disallowed
                callback(window)
            }
        }
    }
}
