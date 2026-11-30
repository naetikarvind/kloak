import SwiftUI

public struct VaultMainView: View {
    @Binding var isUnlocked: Bool
    @Binding var items: [VaultItem]
    @Binding var folders: [VaultFolder]
    @Binding var settings: VaultSettings
    var onLock: () -> Void
    var onSaveItem: (VaultItem) -> Void
    var onDeleteItem: (String) -> Void
    var onSaveSettings: (VaultSettings) -> Void
    var onImport: (String, String) -> (Int, [String])
    var onExport: (String, String?) -> String
    var onChangeMasterPassword: (String, String) async -> Bool

    @State private var selection: NavigationSection = .allItems
    @State private var selectedItemId: String? = nil
    @State private var focus2FAOnItemId: String? = nil
    @State private var preselectedCombineItemIds: Set<String> = []
    @State private var searchText: String = ""
    @State private var twoFAScrollTrigger: Int = 0
    @State private var requestedTwoFASubtype: TwoFASubtype? = nil
    @State private var isShowingNewItemSheet: Bool = false
    @State private var columnVisibility: NavigationSplitViewVisibility = .all
    @State private var preserveSelectionOnNextNavChange: Bool = false
    @ObservedObject private var vaultStore = VaultStore.shared
    @ObservedObject private var updater = UpdaterService.shared
    @ObservedObject private var sessionMonitor = SessionMonitorService.shared

    public init(
        isUnlocked: Binding<Bool>,
        items: Binding<[VaultItem]>,
        folders: Binding<[VaultFolder]>,
        settings: Binding<VaultSettings>,
        onLock: @escaping () -> Void,
        onSaveItem: @escaping (VaultItem) -> Void,
        onDeleteItem: @escaping (String) -> Void,
        onSaveSettings: @escaping (VaultSettings) -> Void,
        onImport: @escaping (String, String) -> (Int, [String]),
        onExport: @escaping (String, String?) -> String,
        onChangeMasterPassword: @escaping (String, String) async -> Bool
    ) {
        self._isUnlocked = isUnlocked
        self._items = items
        self._folders = folders
        self._settings = settings
        self.onLock = onLock
        self.onSaveItem = onSaveItem
        self.onDeleteItem = onDeleteItem
        self.onSaveSettings = onSaveSettings
        self.onImport = onImport
        self.onExport = onExport
        self.onChangeMasterPassword = onChangeMasterPassword
    }

    private var isUtilitySection: Bool {
        switch selection {
        case .generator, .importExport, .settings, .duplicates, .passwordHealth, .combineCredentials, .sessions:
            return true
        default:
            return false
        }
    }

    private var filteredItems: [VaultItem] {
        let base: [VaultItem]
        switch selection {
        case .allItems:
            base = items.filter { !$0.trashed }
        case .favorites:
            base = items.filter { $0.favorite && !$0.trashed }
        case .category(let type):
            if type == .authenticator {
                // Show all 2FA items: authenticators + recovery codes
                base = items.filter { !$0.trashed && $0.is2FA }
            } else if type == .secureNote {
                // Show standard secure notes (recovery codes live under 2FA)
                base = items.filter { $0.type == .secureNote && !$0.trashed && !$0.isRecoveryCode }
            } else {
                base = items.filter { $0.type == type && !$0.trashed }
            }
        case .twoFASubtype:
            // Subtypes in sidebar are jump markers (like website anchor links) that scroll
            // the continuous list to the respective sub-heading; all 2FA items remain in the single list!
            base = items.filter { !$0.trashed && $0.is2FA }
        case .folder(let folderId):
            if let targetFolder = folders.first(where: { $0.id == folderId }) {
                base = items.filter { $0.belongsTo(folder: targetFolder, allFolders: folders) }
            } else {
                base = items.filter { $0.tags.contains(folderId) }
            }
        case .trash:
            base = items.filter { $0.trashed }
        case .generator, .importExport, .settings, .duplicates, .passwordHealth, .combineCredentials, .sessions:
            base = []
        }

        let trimmedQuery = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if !trimmedQuery.isEmpty {
            let terms = trimmedQuery.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
            return base.filter { item in
                let title = item.title.lowercased()
                let username = item.username?.lowercased() ?? ""
                let fullName = item.identity?.fullName?.lowercased() ?? ""
                let email = item.identity?.email?.lowercased() ?? ""
                let cardholder = item.card?.cardholderName?.lowercased() ?? ""
                let aliasEmail = item.alias?.aliasEmail?.lowercased() ?? ""
                let forwardTo = item.alias?.forwardTo?.lowercased() ?? ""
                let issuer = item.authenticatorDetails?.issuer?.lowercased() ?? ""
                let urls = item.urls.map { $0.lowercased() }
                let notes = item.notes?.lowercased() ?? ""

                return terms.allSatisfy { term in
                    title.contains(term) ||
                    username.contains(term) ||
                    fullName.contains(term) ||
                    email.contains(term) ||
                    cardholder.contains(term) ||
                    aliasEmail.contains(term) ||
                    forwardTo.contains(term) ||
                    issuer.contains(term) ||
                    urls.contains { $0.contains(term) } ||
                    notes.contains(term)
                }
            }
        }
        return base
    }

    @ViewBuilder
    private var utilityColumnView: some View {
        switch selection {
        case .duplicates:
            DuplicateManagerView(
                items: $items,
                onSaveItem: onSaveItem,
                onDeleteItem: { id in
                    handleMoveToTrash(id)
                },
                onMergeGroup: { group in
                    VaultStore.shared.mergeDuplicateGroup(group)
                },
                onAutoMergeAll: {
                    VaultStore.shared.autoMergeAllIdenticalDuplicates()
                }
            )
        case .passwordHealth:
            HStack(spacing: 0) {
                PasswordHealthView(
                    items: $items,
                    onSaveItem: onSaveItem,
                    onDeleteItem: { id in handleMoveToTrash(id) },
                    onSelectItem: { id in
                        withAnimation(.easeInOut(duration: 0.2)) {
                            selectedItemId = id
                        }
                    },
                    onEnable2FA: { id in
                        withAnimation(.easeInOut(duration: 0.2)) {
                            focus2FAOnItemId = id
                            selectedItemId = id
                        }
                    }
                )
                .frame(maxWidth: .infinity, maxHeight: .infinity)

                if let selId = selectedItemId, let itemBinding = binding(for: selId) {
                    Divider()
                        .opacity(0.18)

                    ItemDetailView(
                        item: itemBinding,
                        folders: folders,
                        currentSection: selection,
                        onSave: { updated in
                            if let idx = items.firstIndex(where: { $0.id == updated.id }) {
                                items[idx] = updated
                                onSaveItem(updated)
                            }
                        },
                        onDelete: { id in
                            handleMoveToTrash(id)
                            selectedItemId = nil
                        },
                        onRestore: { id in
                            handleRestoreItem(id)
                        },
                        onDeletePermanently: { id in
                            handleDeletePermanently(id)
                            selectedItemId = nil
                        },
                        onClose: {
                            withAnimation(.easeInOut(duration: 0.2)) {
                                selectedItemId = nil
                                focus2FAOnItemId = nil
                            }
                        },
                        onCombineWith: { id in
                            withAnimation(.easeInOut(duration: 0.2)) {
                                preselectedCombineItemIds = [id]
                                selection = .combineCredentials
                            }
                        },
                        startIn2FAEdit: focus2FAOnItemId == selId,
                        onDidFocus2FA: {
                            focus2FAOnItemId = nil
                        }
                    )
                    .id(selId)
                    .frame(minWidth: 320, idealWidth: 360, maxWidth: 420)
                    .background(Color.black.opacity(0.12))
                    .transition(.move(edge: .trailing).combined(with: .opacity))
                }
            }
        case .generator:
            GeneratorView()
        case .sessions:
            SessionMonitorView(onSelectItem: { itemId in
                withAnimation(.easeInOut(duration: 0.2)) {
                    selectedItemId = itemId
                    selection = .allItems
                }
            })
        case .combineCredentials:
            CombineCredentialsView(
                items: $items,
                preselectedItemIds: $preselectedCombineItemIds,
                onSaveItem: onSaveItem,
                onSelectCombinedItem: { newId in
                    withAnimation(.easeInOut(duration: 0.2)) {
                        selectedItemId = newId
                        selection = .allItems
                    }
                }
            )
        case .importExport:
            ImportExportView(
                items: $items,
                onImport: onImport,
                onExport: onExport,
                onSaveItem: onSaveItem
            )
        case .settings:
            SettingsView(
                settings: $settings,
                onSaveSettings: onSaveSettings,
                onChangeMasterPassword: onChangeMasterPassword
            )
        default:
            EmptyView()
        }
    }

    private func handleMoveToTrash(_ id: String) {
        withAnimation(.spring(response: 0.36, dampingFraction: 0.75)) {
            if let idx = items.firstIndex(where: { $0.id == id }) {
                items[idx].trashed = true
                items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
                VaultStore.shared.moveToTrash(id: id)
                if selectedItemId == id {
                    selectedItemId = nil
                }
            }
        }
    }

    private func handleRestoreItem(_ id: String) {
        withAnimation(.spring(response: 0.36, dampingFraction: 0.75)) {
            if let idx = items.firstIndex(where: { $0.id == id }) {
                items[idx].trashed = false
                items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
                VaultStore.shared.restoreItem(id: id)
                if selectedItemId == id {
                    selectedItemId = nil
                }
            }
        }
    }

    private func handleDeletePermanently(_ id: String) {
        withAnimation(.spring(response: 0.36, dampingFraction: 0.75)) {
            items.removeAll { $0.id == id }
            VaultStore.shared.deletePermanently(id: id)
            if selectedItemId == id {
                selectedItemId = nil
            }
        }
    }

    private func handleEmptyTrash() {
        withAnimation(.spring(response: 0.36, dampingFraction: 0.75)) {
            items.removeAll { $0.trashed }
            VaultStore.shared.emptyTrash()
            selectedItemId = nil
        }
    }

    public var body: some View {
        NavigationSplitView {
            SidebarView(
                selection: $selection.animation(.spring(response: 0.36, dampingFraction: 0.76)),
                items: items,
                folders: $folders,
                onLock: onLock,
                onAddItem: { isShowingNewItemSheet = true },
                onCreateFolder: { name in
                    let newFolder = VaultStore.shared.createFolder(name: name)
                    withAnimation(.easeInOut(duration: 0.2)) {
                        selection = .folder(newFolder.id)
                    }
                },
                onDeleteFolder: { id in
                    VaultStore.shared.deleteFolder(id: id)
                    if case .folder(let currentFolderId) = selection, currentFolderId == id {
                        withAnimation(.easeInOut(duration: 0.2)) {
                            selection = .allItems
                        }
                    }
                },
                onSelectTwoFASubtype: { sub in
                    requestedTwoFASubtype = sub
                    twoFAScrollTrigger += 1
                }
            )
            .navigationSplitViewColumnWidth(min: 210, ideal: 235, max: 270)
        } detail: {
            VStack(spacing: 0) {
                if selection != .sessions,
                   let topAlert = sessionMonitor.activeAlerts.first(where: { !$0.dismissed }) {
                    let isExpired = topAlert.severity == "expired" || topAlert.severity == "security_revoked"
                    let accentColor = isExpired ? LiquidGlassTheme.roseAccent : LiquidGlassTheme.amberAccent

                    HStack(spacing: 10) {
                        Image(systemName: isExpired ? "lock.trianglebadge.exclamationmark.fill" : "clock.badge.exclamationmark.fill")
                            .font(.system(size: 13, weight: .bold))
                            .foregroundColor(accentColor)

                        Text(topAlert.message)
                            .font(.system(size: 11.5, weight: .medium))
                            .lineLimit(1)

                        Spacer()

                        if !topAlert.loginUrl.isEmpty {
                            Button("Sign In") {
                                sessionMonitor.openLoginUrl(topAlert.loginUrl)
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: true, tintColor: accentColor))
                        }

                        Button("Sessions") {
                            withAnimation(.easeInOut(duration: 0.2)) {
                                selection = .sessions
                            }
                        }
                        .buttonStyle(GlassCapsuleButton(isPrimary: false))

                        Button(action: {
                            sessionMonitor.dismissAlert(id: topAlert.id)
                        }) {
                            Image(systemName: "xmark")
                                .font(.system(size: 10, weight: .bold))
                                .foregroundColor(.secondary)
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(accentColor.opacity(0.14))
                    .overlay(Rectangle().frame(height: 1).foregroundColor(accentColor.opacity(0.28)), alignment: .bottom)
                }

                ZStack {
                    if isUtilitySection {
                        utilityColumnView
                            .id(selection)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .transition(
                                .asymmetric(
                                    insertion: .opacity.combined(with: .scale(scale: 0.985)).combined(with: .offset(x: 16)),
                                    removal: .opacity.combined(with: .scale(scale: 0.985)).combined(with: .offset(x: -16))
                                )
                            )
                    } else {
                    HStack(spacing: 0) {
                        ItemListView(
                            items: filteredItems,
                            folders: folders,
                            currentSection: selection,
                            selectedItemId: $selectedItemId,
                            searchText: $searchText,
                            twoFAScrollTrigger: twoFAScrollTrigger,
                            requestedTwoFASubtype: requestedTwoFASubtype,
                            onToggleFavorite: { id in
                                withAnimation(.spring(response: 0.36, dampingFraction: 0.72)) {
                                    if let idx = items.firstIndex(where: { $0.id == id }) {
                                        items[idx].favorite.toggle()
                                        items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
                                        onSaveItem(items[idx])
                                    }
                                }
                            },
                            onAddItem: { isShowingNewItemSheet = true },
                            onMoveToFolder: { item, targetFolder in
                                if let idx = items.firstIndex(where: { $0.id == item.id }) {
                                    items[idx].setFolder(targetFolder, allFolders: folders)
                                    onSaveItem(items[idx])
                                }
                            },
                            onDeleteItem: { id in
                                handleMoveToTrash(id)
                            },
                            onRestoreItem: { id in
                                handleRestoreItem(id)
                            },
                            onDeletePermanently: { id in
                                handleDeletePermanently(id)
                            },
                            onEmptyTrash: {
                                handleEmptyTrash()
                            }
                        )
                        .frame(minWidth: 260, idealWidth: 280, maxWidth: 320)
                        .background(Color.black.opacity(0.12))
                        .animation(.spring(response: 0.36, dampingFraction: 0.76), value: selection)
                        .animation(.spring(response: 0.36, dampingFraction: 0.76), value: filteredItems)

                        Divider()
                            .opacity(0.18)

                        ZStack {
                            if let selId = selectedItemId, let itemBinding = binding(for: selId) {
                                ItemDetailView(
                                    item: itemBinding,
                                    folders: folders,
                                    currentSection: selection,
                                    onSave: { updated in
                                        if let idx = items.firstIndex(where: { $0.id == updated.id }) {
                                            items[idx] = updated
                                            onSaveItem(updated)
                                        }
                                    },
                                    onDelete: { id in
                                        handleMoveToTrash(id)
                                    },
                                    onRestore: { id in
                                        handleRestoreItem(id)
                                    },
                                    onDeletePermanently: { id in
                                        handleDeletePermanently(id)
                                    },
                                    onCombineWith: { id in
                                        withAnimation(.easeInOut(duration: 0.2)) {
                                            preselectedCombineItemIds = [id]
                                            selection = .combineCredentials
                                        }
                                    },
                                    startIn2FAEdit: focus2FAOnItemId == selId,
                                    onDidFocus2FA: {
                                        focus2FAOnItemId = nil
                                    }
                                )
                                .id(selId)
                                .transition(.opacity.combined(with: .offset(y: 4)))
                            } else {
                                VStack(spacing: 12) {
                                    KloakLogoView(size: 56, glow: true)
                                    Text("No Item Selected")
                                        .font(.system(size: 14, weight: .semibold))
                                        .foregroundColor(.secondary)
                                    Text("Choose a credential from the list or press + to create one.")
                                        .font(.system(size: 11))
                                        .foregroundColor(.secondary.opacity(0.7))
                                }
                                .frame(maxWidth: .infinity, maxHeight: .infinity)
                                .transition(.opacity)
                            }
                        }
                        .frame(minWidth: 380, maxWidth: .infinity, maxHeight: .infinity)
                    }
                    .transition(
                        .asymmetric(
                            insertion: .opacity.combined(with: .scale(scale: 0.985)).combined(with: .offset(x: -16)),
                            removal: .opacity.combined(with: .scale(scale: 0.985)).combined(with: .offset(x: 16))
                        )
                    )
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            } // end outer detail VStack
        }
        .navigationSplitViewStyle(.balanced)
        .tint(LiquidGlassTheme.primaryAccent)
        .accentColor(LiquidGlassTheme.primaryAccent)
        .animation(.spring(response: 0.36, dampingFraction: 0.85, blendDuration: 0.2), value: isUtilitySection)
        .animation(.easeInOut(duration: 0.22), value: selection)
        .animation(.easeInOut(duration: 0.18), value: selectedItemId)
        .onAppear {
            triggerWindowResize(for: selection, selectedId: selectedItemId, animated: false)
            LogoService.shared.prefetchLogos(for: items)
            VaultStore.shared.sanitizeAllItemTitles()
            updater.checkForUpdates(userInitiated: false)
            applyPendingDeepLinkIfNeeded()
        }
        .onChange(of: vaultStore.deepLinkRequest) { _, _ in
            applyPendingDeepLinkIfNeeded()
        }
        .onChange(of: selection) { _, newSel in
            VaultStore.shared.recordUserActivity()
            if preserveSelectionOnNextNavChange {
                preserveSelectionOnNextNavChange = false
                focus2FAOnItemId = nil
                searchText = ""
                triggerWindowResize(for: newSel, selectedId: selectedItemId, animated: true)
            } else {
                selectedItemId = nil
                focus2FAOnItemId = nil
                searchText = ""
                triggerWindowResize(for: newSel, selectedId: nil, animated: true)
            }
        }
        .onChange(of: selectedItemId) { oldId, newId in
            VaultStore.shared.recordUserActivity()
            if selection == .passwordHealth && (oldId == nil) != (newId == nil) {
                triggerWindowResize(for: selection, selectedId: newId, animated: true)
            }
        }
        .onChange(of: searchText) { _, _ in
            VaultStore.shared.recordUserActivity()
        }
        .sheet(isPresented: $isShowingNewItemSheet) {
            NewItemSheet(
                initialType: {
                    if case .category(let t) = selection { return t }
                    if case .twoFASubtype = selection { return .authenticator }
                    return .login
                }(),
                folders: folders,
                initialFolderId: {
                    if case .folder(let fId) = selection { return fId }
                    return nil
                }(),
                onAdd: { newItem in
                    items.append(newItem)
                    onSaveItem(newItem)
                    selectedItemId = newItem.id
                    isShowingNewItemSheet = false
                },
                onCancel: {
                    isShowingNewItemSheet = false
                }
            )
        }
        .sheet(isPresented: $updater.showUpdateSheet) {
            UpdateSheet()
        }
    }

    private func applyPendingDeepLinkIfNeeded() {
        guard let req = vaultStore.deepLinkRequest else { return }
        vaultStore.deepLinkRequest = nil
        searchText = ""

        let matchedItem = req.itemId.flatMap { targetId in items.first(where: { $0.id == targetId && !$0.trashed }) }
        let targetSection: NavigationSection = {
            if !req.preferLoginsTab {
                return .allItems
            }
            if let item = matchedItem {
                if item.type == .login {
                    return .category(.login)
                }
                return .allItems
            }
            return .category(.login)
        }()

        withAnimation(.spring(response: 0.32, dampingFraction: 0.84)) {
            if selection != targetSection {
                preserveSelectionOnNextNavChange = true
                selection = targetSection
            }
            if let item = matchedItem {
                selectedItemId = item.id
            }
        }
    }

    private func triggerWindowResize(for sec: NavigationSection, selectedId: String? = nil, animated: Bool = true) {
        switch sec {
        case .passwordHealth:
            if selectedId != nil {
                WindowSizeManager.shared.resize(to: .vaultThreePaneExpanded, animated: animated)
            } else {
                WindowSizeManager.shared.resize(to: .vaultItems, animated: animated)
            }
        case .combineCredentials:
            WindowSizeManager.shared.resize(to: .vaultCombine, animated: animated)
        case .duplicates:
            WindowSizeManager.shared.resize(to: .vaultDuplicates, animated: animated)
        case .settings:
            WindowSizeManager.shared.resize(to: .vaultSettings, animated: animated)
        case .generator:
            WindowSizeManager.shared.resize(to: .vaultGenerator, animated: animated)
        case .importExport:
            WindowSizeManager.shared.resize(to: .vaultImport, animated: animated)
        default:
            WindowSizeManager.shared.resize(to: .vaultItems, animated: animated)
        }
    }

    private func binding(for id: String) -> Binding<VaultItem>? {
        guard let index = items.firstIndex(where: { $0.id == id }) else { return nil }
        return Binding(
            get: { self.items[index] },
            set: { self.items[index] = $0 }
        )
    }
}

public struct NewItemSheet: View {
    var initialType: ItemType = .login
    var folders: [VaultFolder] = []
    var initialFolderId: String? = nil
    var onAdd: (VaultItem) -> Void
    var onCancel: () -> Void

    @State private var type: ItemType = .login
    @State private var title: String = ""
    @State private var selectedFolderId: String = ""
    @State private var notes: String = ""

    // Login fields
    @State private var username: String = ""
    @State private var password: String = ""
    @State private var url: String = ""
    @State private var totpSecret: String = ""
    @State private var showPassword: Bool = false

    // Payment Card fields
    @State private var cardholderName: String = ""
    @State private var cardNumber: String = ""
    @State private var cardBrand: String = "visa"
    @State private var expMonth: String = ""
    @State private var expYear: String = ""
    @State private var cvv: String = ""
    @State private var billingAddress: String = ""

    // Identity fields
    @State private var firstName: String = ""
    @State private var lastName: String = ""
    @State private var identityEmail: String = ""
    @State private var phone: String = ""
    @State private var address1: String = ""
    @State private var city: String = ""
    @State private var state: String = ""
    @State private var zip: String = ""
    @State private var country: String = "United States"
    @State private var dateOfBirth: String = ""
    @State private var passportNumber: String = ""
    @State private var ssn: String = ""

    // Alias fields
    @State private var aliasEmail: String = ""
    @State private var forwardTo: String = ""
    @State private var aliasProvider: String = "DuckDuckGo"

    // Authenticator fields
    @State private var authIssuer: String = ""
    @State private var authAlgorithm: String = "TOTP"
    @State private var authDigits: Int = 6
    @State private var authPeriod: Int = 30

    @FocusState private var isTitleFocused: Bool

    public init(
        initialType: ItemType = .login,
        folders: [VaultFolder] = [],
        initialFolderId: String? = nil,
        onAdd: @escaping (VaultItem) -> Void,
        onCancel: @escaping () -> Void
    ) {
        self.initialType = initialType
        self.folders = folders
        self.initialFolderId = initialFolderId
        self.onAdd = onAdd
        self.onCancel = onCancel
        self._type = State(initialValue: initialType)
        self._selectedFolderId = State(initialValue: initialFolderId ?? "")
    }

    public var body: some View {
        VStack(spacing: 0) {
            // Header
            HStack(spacing: 12) {
                FaviconView(
                    urls: url.isEmpty ? [] : [url],
                    title: title,
                    itemType: type,
                    size: 36
                )

                VStack(alignment: .leading, spacing: 2) {
                    Text(title.isEmpty ? "New \(type.displayName)" : title)
                        .font(.system(size: 15, weight: .bold))
                        .lineLimit(1)
                    Text("Add credential to secure encrypted vault")
                        .font(.system(size: 11))
                        .foregroundColor(.secondary)
                }

                Spacer()
            }
            .padding(16)
            .background(Color.black.opacity(0.2))

            Divider().opacity(0.15)

            // Form Content
            ScrollView {
                VStack(spacing: 14) {
                    // Type selector — scrollable pill bar
                    VStack(alignment: .leading, spacing: 6) {
                        Text("ITEM TYPE")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundColor(.secondary)

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 6) {
                                ForEach(ItemType.allCases) { t in
                                    Button(action: { type = t }) {
                                        HStack(spacing: 5) {
                                            Image(systemName: t.iconName)
                                                .font(.system(size: 11, weight: .semibold))
                                            Text(t.displayName)
                                                .font(.system(size: 12, weight: .semibold))
                                        }
                                        .padding(.horizontal, 12)
                                        .padding(.vertical, 7)
                                        .background(
                                            type == t
                                                ? Color.accentColor
                                                : Color.white.opacity(0.08)
                                        )
                                        .foregroundColor(
                                            type == t ? .white : .secondary
                                        )
                                        .clipShape(Capsule())
                                        .overlay(
                                            Capsule()
                                                .stroke(
                                                    type == t
                                                        ? Color.clear
                                                        : Color.white.opacity(0.1),
                                                    lineWidth: 1
                                                )
                                        )
                                    }
                                    .buttonStyle(.plain)
                                    .animation(.easeInOut(duration: 0.15), value: type)
                                }
                            }
                            .padding(.horizontal, 2)
                            .padding(.vertical, 2)
                        }
                        .padding(4)
                        .background(Color.black.opacity(0.25))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    // Title
                    VStack(alignment: .leading, spacing: 6) {
                        Text("TITLE")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundColor(.secondary)

                        TextField(titlePlaceholder, text: $title)
                            .textFieldStyle(.plain)
                            .font(.system(size: 13))
                            .padding(9)
                            .background(Color.black.opacity(0.3))
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                            .focused($isTitleFocused)
                    }

                    // Folder
                    if !folders.isEmpty {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("FOLDER")
                                .font(.system(size: 10, weight: .bold))
                                .foregroundColor(.secondary)

                            HStack(spacing: 8) {
                                Image(systemName: "folder.fill")
                                    .font(.system(size: 12))
                                    .foregroundColor(LiquidGlassTheme.primaryAccent)

                                Picker("", selection: $selectedFolderId) {
                                    Text("No Folder (General)").tag("")
                                    Divider()
                                    ForEach(folders) { f in
                                        Text(f.name).tag(f.id)
                                    }
                                }
                                .labelsHidden()
                                .pickerStyle(.menu)
                            }
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(Color.black.opacity(0.3))
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                        }
                    }

                    // Type-specific input fields
                    switch type {
                    case .login:
                        loginFields
                    case .card:
                        cardFields
                    case .identity:
                        identityFields
                    case .emailAlias:
                        aliasFields
                    case .authenticator:
                        authenticatorFields
                    case .secureNote:
                        EmptyView()
                    }

                    // Notes
                    VStack(alignment: .leading, spacing: 6) {
                        Text("NOTES")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundColor(.secondary)

                        TextEditor(text: $notes)
                            .font(.system(size: 12))
                            .frame(minHeight: type == .secureNote ? 120 : 60)
                            .padding(6)
                            .background(Color.black.opacity(0.3))
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                    }
                }
                .padding(16)
            }

            Divider().opacity(0.15)

            // Actions Footer
            HStack(spacing: 12) {
                Button(action: onCancel) {
                    Label("Cancel", systemImage: "xmark")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: false))

                Spacer()

                Button(action: handleSave) {
                    Label("Save to Vault", systemImage: "checkmark")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: true))
                .disabled(!canSave)
            }
            .padding(16)
            .background(Color.black.opacity(0.2))
        }
        .frame(width: 480, height: 560)
        .background(.ultraThinMaterial)
    }

    private var titlePlaceholder: String {
        switch type {
        case .login: return "e.g. GitHub, Google, Netflix"
        case .card: return "e.g. Personal Visa, Apple Card"
        case .identity: return "e.g. Personal Profile, Work Identity"
        case .emailAlias: return "e.g. Shopping Alias, Newsletter Mailbox"
        case .authenticator: return "e.g. AWS Root Account, GitHub 2FA"
        case .secureNote: return "e.g. Server Recovery Keys, Wi-Fi Passwords"
        }
    }

    private var canSave: Bool {
        if !title.trimmingCharacters(in: .whitespaces).isEmpty { return true }
        switch type {
        case .login: return !username.isEmpty || !url.isEmpty
        case .card: return !cardholderName.isEmpty || !cardNumber.isEmpty
        case .identity: return !firstName.isEmpty || !identityEmail.isEmpty
        case .emailAlias: return !aliasEmail.isEmpty
        case .authenticator: return !totpSecret.isEmpty || !authIssuer.isEmpty
        case .secureNote: return !notes.isEmpty
        }
    }

    // MARK: - Login Fields

    @ViewBuilder
    private var loginFields: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("USERNAME / EMAIL").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("user@example.com", text: $username)
                .textFieldStyle(.plain)
                .padding(8)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }

        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("PASSWORD").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                Spacer()
                Button(action: generateSecurePassword) {
                    HStack(spacing: 3) {
                        Image(systemName: "dice.fill")
                        Text("Generate")
                    }
                    .font(.system(size: 10, weight: .bold))
                    .foregroundColor(LiquidGlassTheme.primaryAccent)
                }
                .buttonStyle(.plain)
            }

            HStack {
                if showPassword {
                    TextField("Password", text: $password)
                        .textFieldStyle(.plain)
                        .font(.system(size: 12, design: .monospaced))
                } else {
                    SecureField("Password", text: $password)
                        .textFieldStyle(.plain)
                        .font(.system(size: 12))
                }

                Button(action: { showPassword.toggle() }) {
                    Image(systemName: showPassword ? "eye.slash" : "eye")
                        .font(.system(size: 11))
                        .foregroundColor(.secondary)
                }
                .buttonStyle(.plain)
            }
            .padding(8)
            .background(Color.black.opacity(0.3))
            .clipShape(RoundedRectangle(cornerRadius: 8))
        }

        VStack(alignment: .leading, spacing: 6) {
            Text("WEBSITE URL").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("https://example.com", text: $url)
                .textFieldStyle(.plain)
                .padding(8)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .onChange(of: url) { _, newUrl in
                    if title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                        let brand = BrandTitleService.formatDomainToBrand(newUrl)
                        if !brand.isEmpty && brand != newUrl {
                            title = brand
                        }
                    }
                }
        }

        VStack(alignment: .leading, spacing: 6) {
            Text("2FA SECRET KEY (TOTP)").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("JBSWY3DPEHPK3PXP (Base32)", text: $totpSecret)
                .textFieldStyle(.plain)
                .font(.system(size: 12, design: .monospaced))
                .padding(8)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
    }

    // MARK: - Card Fields

    @ViewBuilder
    private var cardFields: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("CARDHOLDER NAME").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("John Doe", text: $cardholderName)
                .textFieldStyle(.plain)
                .padding(8)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }

        VStack(alignment: .leading, spacing: 6) {
            Text("CARD NUMBER").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("4532 •••• •••• 8890", text: $cardNumber)
                .textFieldStyle(.plain)
                .font(.system(size: 12, design: .monospaced))
                .padding(8)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }

        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                Text("BRAND").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                Picker("", selection: $cardBrand) {
                    Text("Visa").tag("visa")
                    Text("Mastercard").tag("mastercard")
                    Text("Amex").tag("amex")
                    Text("Discover").tag("discover")
                    Text("Other").tag("other")
                }
                .labelsHidden()
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("EXP MM").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("MM", text: $expMonth)
                    .textFieldStyle(.plain)
                    .padding(8)
                    .background(Color.black.opacity(0.3))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("EXP YYYY").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("YYYY", text: $expYear)
                    .textFieldStyle(.plain)
                    .padding(8)
                    .background(Color.black.opacity(0.3))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("CVV").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("123", text: $cvv)
                    .textFieldStyle(.plain)
                    .padding(8)
                    .background(Color.black.opacity(0.3))
                    .clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }

        VStack(alignment: .leading, spacing: 6) {
            Text("BILLING ADDRESS").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("123 Main St, Springfield, OR 97477", text: $billingAddress)
                .textFieldStyle(.plain)
                .padding(8)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
    }

    // MARK: - Identity Fields

    @ViewBuilder
    private var identityFields: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                Text("FIRST NAME").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("First Name", text: $firstName).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("LAST NAME").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("Last Name", text: $lastName).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }

        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                Text("EMAIL").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("john.doe@example.com", text: $identityEmail).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("PHONE").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("+1 (555) 019-2834", text: $phone).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }

        VStack(alignment: .leading, spacing: 4) {
            Text("STREET ADDRESS").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("123 Main St, Apt 4B", text: $address1).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
        }

        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                Text("CITY").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("San Francisco", text: $city).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("STATE").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("CA", text: $state).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("ZIP").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("94105", text: $zip).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }

        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                Text("COUNTRY").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("United States", text: $country).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("DATE OF BIRTH").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("YYYY-MM-DD", text: $dateOfBirth).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }

        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
                Text("PASSPORT NUMBER").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("Optional", text: $passportNumber).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("SSN / ID NUMBER").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                TextField("Optional", text: $ssn).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
            }
        }
    }

    // MARK: - Alias Fields

    @ViewBuilder
    private var aliasFields: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("ALIAS EMAIL ADDRESS").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("alias_xyz123@duck.com", text: $aliasEmail).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
        }

        VStack(alignment: .leading, spacing: 4) {
            Text("FORWARD TO REAL EMAIL").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("real.address@example.com", text: $forwardTo).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
        }

        VStack(alignment: .leading, spacing: 4) {
            Text("ALIAS PROVIDER").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            Picker("", selection: $aliasProvider) {
                Text("DuckDuckGo").tag("DuckDuckGo")
                Text("SimpleLogin").tag("SimpleLogin")
                Text("Firefox Relay").tag("Firefox Relay")
                Text("iCloud Hide My Email").tag("iCloud")
                Text("Custom").tag("Custom")
            }
            .labelsHidden()
        }
    }

    // MARK: - Authenticator Fields

    @ViewBuilder
    private var authenticatorFields: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("ISSUER / SERVICE NAME").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("e.g. AWS, GitHub, Google", text: $authIssuer).textFieldStyle(.plain).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
        }

        VStack(alignment: .leading, spacing: 4) {
            Text("SECRET KEY (BASE32 OR OTPAUTH://)").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
            TextField("JBSWY3DPEHPK3PXP", text: $totpSecret).textFieldStyle(.plain).font(.system(size: 12, design: .monospaced)).padding(8).background(Color.black.opacity(0.3)).clipShape(RoundedRectangle(cornerRadius: 6))
        }

        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text("ALGORITHM").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                Picker("", selection: $authAlgorithm) {
                    Text("TOTP (Time-based)").tag("TOTP")
                    Text("HOTP (Counter-based)").tag("HOTP")
                }
                .labelsHidden()
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("DIGITS").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                Picker("", selection: $authDigits) {
                    Text("6 digits").tag(6)
                    Text("8 digits").tag(8)
                }
                .labelsHidden()
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("PERIOD").font(.system(size: 10, weight: .bold)).foregroundColor(.secondary)
                Picker("", selection: $authPeriod) {
                    Text("30s").tag(30)
                    Text("60s").tag(60)
                }
                .labelsHidden()
            }
        }
    }

    private func generateSecurePassword() {
        let pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*"
        var res = ""
        for _ in 0..<20 {
            if let ch = pool.randomElement() {
                res.append(ch)
            }
        }
        password = res
        showPassword = true
    }

    private func handleSave() {
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let finalTitle: String
        if trimmedTitle.isEmpty {
            if !url.isEmpty {
                finalTitle = BrandTitleService.formatDomainToBrand(url)
            } else {
                finalTitle = (type == .card ? "Payment Card" : type == .identity ? "Identity Profile" : "Untitled")
            }
        } else {
            finalTitle = BrandTitleService.cleanTitle(trimmedTitle, url: url)
        }
        let trimmedNotes = notes.trimmingCharacters(in: .whitespacesAndNewlines)

        var cardObj: CardDetails? = nil
        var idObj: IdentityDetails? = nil
        var aliasObj: AliasDetails? = nil
        var authObj: AuthenticatorDetails? = nil
        var itemUsername: String? = nil
        var itemPassword: String? = nil
        var itemUrls: [String] = []
        var itemTotp: String? = nil

        switch type {
        case .login:
            itemUsername = username.isEmpty ? nil : username.trimmingCharacters(in: .whitespacesAndNewlines)
            itemPassword = password.isEmpty ? nil : password
            if !url.isEmpty { itemUrls = [url.trimmingCharacters(in: .whitespacesAndNewlines)] }
            let t = totpSecret.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: " ", with: "")
            itemTotp = t.isEmpty ? nil : t

        case .card:
            itemUsername = cardholderName.isEmpty ? nil : cardholderName.trimmingCharacters(in: .whitespacesAndNewlines)
            itemPassword = cvv.isEmpty ? nil : cvv.trimmingCharacters(in: .whitespacesAndNewlines)
            cardObj = CardDetails(
                cardholderName: cardholderName.isEmpty ? nil : cardholderName.trimmingCharacters(in: .whitespacesAndNewlines),
                number: cardNumber.isEmpty ? nil : cardNumber.trimmingCharacters(in: .whitespacesAndNewlines),
                brand: cardBrand,
                expMonth: expMonth.isEmpty ? nil : expMonth.trimmingCharacters(in: .whitespacesAndNewlines),
                expYear: expYear.isEmpty ? nil : expYear.trimmingCharacters(in: .whitespacesAndNewlines),
                cvv: cvv.isEmpty ? nil : cvv.trimmingCharacters(in: .whitespacesAndNewlines),
                billingAddress: billingAddress.isEmpty ? nil : billingAddress.trimmingCharacters(in: .whitespacesAndNewlines)
            )

        case .identity:
            let fn = [firstName, lastName].map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }.joined(separator: " ")
            itemUsername = fn.isEmpty ? (identityEmail.isEmpty ? nil : identityEmail) : fn
            idObj = IdentityDetails(
                firstName: firstName.isEmpty ? nil : firstName.trimmingCharacters(in: .whitespacesAndNewlines),
                lastName: lastName.isEmpty ? nil : lastName.trimmingCharacters(in: .whitespacesAndNewlines),
                email: identityEmail.isEmpty ? nil : identityEmail.trimmingCharacters(in: .whitespacesAndNewlines),
                phone: phone.isEmpty ? nil : phone.trimmingCharacters(in: .whitespacesAndNewlines),
                address1: address1.isEmpty ? nil : address1.trimmingCharacters(in: .whitespacesAndNewlines),
                city: city.isEmpty ? nil : city.trimmingCharacters(in: .whitespacesAndNewlines),
                state: state.isEmpty ? nil : state.trimmingCharacters(in: .whitespacesAndNewlines),
                zip: zip.isEmpty ? nil : zip.trimmingCharacters(in: .whitespacesAndNewlines),
                country: country.isEmpty ? nil : country.trimmingCharacters(in: .whitespacesAndNewlines),
                dateOfBirth: dateOfBirth.isEmpty ? nil : dateOfBirth.trimmingCharacters(in: .whitespacesAndNewlines),
                passportNumber: passportNumber.isEmpty ? nil : passportNumber.trimmingCharacters(in: .whitespacesAndNewlines),
                ssn: ssn.isEmpty ? nil : ssn.trimmingCharacters(in: .whitespacesAndNewlines)
            )

        case .emailAlias:
            itemUsername = aliasEmail.isEmpty ? nil : aliasEmail.trimmingCharacters(in: .whitespacesAndNewlines)
            aliasObj = AliasDetails(
                aliasEmail: aliasEmail.isEmpty ? nil : aliasEmail.trimmingCharacters(in: .whitespacesAndNewlines),
                forwardTo: forwardTo.isEmpty ? nil : forwardTo.trimmingCharacters(in: .whitespacesAndNewlines),
                provider: aliasProvider
            )

        case .authenticator:
            let t = totpSecret.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: " ", with: "")
            itemTotp = t.isEmpty ? nil : t
            itemUsername = authIssuer.isEmpty ? nil : authIssuer.trimmingCharacters(in: .whitespacesAndNewlines)
            authObj = AuthenticatorDetails(
                issuer: authIssuer.isEmpty ? nil : authIssuer.trimmingCharacters(in: .whitespacesAndNewlines),
                algorithm: authAlgorithm,
                digits: authDigits,
                period: authPeriod
            )

        case .secureNote:
            break
        }

        var itemTags: [String] = []
        if let sel = folders.first(where: { $0.id == selectedFolderId }) {
            itemTags.append(sel.id)
            itemTags.append(sel.name)
        }

        let item = VaultItem(
            type: type,
            title: finalTitle,
            username: itemUsername,
            password: itemPassword,
            urls: itemUrls,
            notes: trimmedNotes.isEmpty ? nil : trimmedNotes,
            totpSecret: itemTotp,
            card: cardObj,
            identity: idObj,
            alias: aliasObj,
            authenticatorDetails: authObj,
            tags: itemTags
        )

        onAdd(item)
    }
}
