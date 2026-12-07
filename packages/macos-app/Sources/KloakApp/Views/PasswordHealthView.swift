import SwiftUI

public struct PasswordHealthView: View {
    @Binding var items: [VaultItem]
    var onSaveItem: ((VaultItem) -> Void)?
    var onDeleteItem: ((String) -> Void)?   // called with item ID to delete (soft-delete)
    var onSelectItem: ((String) -> Void)?
    var onEnable2FA: ((String) -> Void)? = nil

    @ObservedObject private var vaultStore = VaultStore.shared

    @State private var selectedFilter: Int = 0 // 0: All, 1: Reused, 2: Weak, 3: Missing 2FA, 4: Ignored
    @State private var searchText: String = ""
    @State private var revealedPasswordIds: Set<String> = []
    @State private var updatedItemId: String? = nil
    @State private var statusMessage: String? = nil
    @State private var lastIgnoredGroupId: String? = nil
    /// Group currently pending merge confirmation
    @State private var groupToMerge: ReusedPasswordGroup? = nil

    private var reusedGroups: [ReusedPasswordGroup] {
        let all = DuplicateDetectorService.shared.findReusedPasswords(in: items)
            .filter { !vaultStore.ignoredHealthIssueIds.contains($0.id) }
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return all }
        let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        return all.filter { group in
            group.items.contains { item in
                let title = item.title.lowercased()
                let username = item.username?.lowercased() ?? ""
                let urls = item.urls.map { $0.lowercased() }
                return terms.allSatisfy { term in
                    title.contains(term) ||
                    username.contains(term) ||
                    urls.contains { $0.contains(term) }
                }
            }
        }
    }

    private var ignoredReusedGroups: [ReusedPasswordGroup] {
        let all = DuplicateDetectorService.shared.findReusedPasswords(in: items)
            .filter { vaultStore.ignoredHealthIssueIds.contains($0.id) }
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return all }
        let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        return all.filter { group in
            group.items.contains { item in
                let title = item.title.lowercased()
                let username = item.username?.lowercased() ?? ""
                let urls = item.urls.map { $0.lowercased() }
                return terms.allSatisfy { term in
                    title.contains(term) ||
                    username.contains(term) ||
                    urls.contains { $0.contains(term) }
                }
            }
        }
    }

    private var weakPasswords: [WeakPasswordItem] {
        let all = DuplicateDetectorService.shared.findWeakPasswords(in: items)
            .filter { !vaultStore.ignoredHealthIssueIds.contains($0.id) && !vaultStore.ignoredHealthIssueIds.contains($0.item.id) }
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return all }
        let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        return all.filter { item in
            let title = item.item.title.lowercased()
            let username = item.item.username?.lowercased() ?? ""
            let urls = item.item.urls.map { $0.lowercased() }
            return terms.allSatisfy { term in
                title.contains(term) ||
                username.contains(term) ||
                urls.contains { $0.contains(term) }
            }
        }
    }

    private var ignoredWeakPasswords: [WeakPasswordItem] {
        let all = DuplicateDetectorService.shared.findWeakPasswords(in: items)
            .filter { vaultStore.ignoredHealthIssueIds.contains($0.id) || vaultStore.ignoredHealthIssueIds.contains($0.item.id) }
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return all }
        let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        return all.filter { item in
            let title = item.item.title.lowercased()
            let username = item.item.username?.lowercased() ?? ""
            let urls = item.item.urls.map { $0.lowercased() }
            return terms.allSatisfy { term in
                title.contains(term) ||
                username.contains(term) ||
                urls.contains { $0.contains(term) }
            }
        }
    }

    private var missing2FA: [Missing2FAItem] {
        let all = DuplicateDetectorService.shared.findMissing2FA(in: items)
        let trimmed = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return all }
        let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
        return all.filter { item in
            let title = item.item.title.lowercased()
            let username = item.item.username?.lowercased() ?? ""
            let urls = item.item.urls.map { $0.lowercased() }
            return terms.allSatisfy { term in
                title.contains(term) ||
                username.contains(term) ||
                urls.contains { $0.contains(term) }
            }
        }
    }

    private var totalReusedLogins: Int {
        reusedGroups.reduce(0) { $0 + $1.items.count }
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                // Header & Equal-Width Stats
                headerSection

                // Filter & Search Controls
                controlsBar

                if let status = statusMessage {
                    HStack(spacing: 8) {
                        Image(systemName: "checkmark.circle.fill")
                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                        Text(status)
                            .font(.system(size: 12, weight: .medium))
                            .foregroundColor(.primary)
                        Spacer()
                        if let lastId = lastIgnoredGroupId {
                            Button("Undo") {
                                _ = withAnimation(.easeOut(duration: 0.2)) {
                                    vaultStore.unignoreReusedGroup(id: lastId)
                                }
                                lastIgnoredGroupId = nil
                                statusMessage = "Restored group to active audit list."
                            }
                            .font(.system(size: 11, weight: .bold))
                            .foregroundColor(LiquidGlassTheme.primaryAccent)
                            .buttonStyle(.plain)
                        }
                        Button(action: { statusMessage = nil }) {
                            Image(systemName: "xmark")
                                .font(.system(size: 10, weight: .bold))
                                .foregroundColor(.secondary)
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(LiquidGlassTheme.emeraldAccent.opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(LiquidGlassTheme.emeraldAccent.opacity(0.3), lineWidth: 1)
                    )
                }

                // Main Content
                let totalIgnoredCount = ignoredReusedGroups.count + ignoredWeakPasswords.count
                let isListEmpty = (selectedFilter == 4) ? totalIgnoredCount == 0 : (reusedGroups.isEmpty && weakPasswords.isEmpty && (selectedFilter == 3 ? missing2FA.isEmpty : true))
                if isListEmpty {
                    emptyHealthStateView
                } else {
                    healthIssuesContent
                }
            }
            .padding(24)
        }
        .alert(
            "Merge \(groupToMerge?.items.count ?? 0) Logins?",
            isPresented: Binding(
                get: { groupToMerge != nil },
                set: { if !$0 { groupToMerge = nil } }
            )
        ) {
            Button("Cancel", role: .cancel) {
                groupToMerge = nil
            }
            Button("Merge Logins", role: .destructive) {
                if let g = groupToMerge {
                    groupToMerge = nil
                    handleMergeGroup(g)
                }
            }
        } message: {
            if let group = groupToMerge {
                Text("Consolidate \(group.items.count) logins sharing this password into a single complete item (\"\(group.items.first?.title ?? "")\").\n\n• Same fields: preserved\n• Different URLs, tags, and notes: combined\n• Redundant duplicate items: moved to Trash")
            }
        }
    }

    // MARK: - Header Section

    private var headerSection: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 4) {
                Text("Password Security & Health")
                    .font(.system(size: 20, weight: .bold))
                Text("Audit vault security, detect reused or weak passwords, and strengthen vulnerable logins.")
                    .font(.system(size: 12))
                    .foregroundColor(.secondary)
            }

            // Quick Stats Row (Strictly Equal-Width Containers)
            HStack(spacing: 12) {
                statCard(
                    title: "Reused Passwords",
                    value: "\(reusedGroups.count) groups",
                    subtitle: "\(totalReusedLogins) affected logins",
                    color: Color.red.opacity(0.85),
                    icon: "shield.slash.fill"
                )

                statCard(
                    title: "Weak Passwords",
                    value: "\(weakPasswords.count)",
                    subtitle: "Short or simple patterns",
                    color: LiquidGlassTheme.amberAccent,
                    icon: "exclamationmark.shield.fill"
                )

                statCard(
                    title: "Missing 2FA",
                    value: "\(missing2FA.count)",
                    subtitle: "Logins without TOTP",
                    color: Color.purple.opacity(0.85),
                    icon: "clock.badge.exclamationmark.fill"
                )
            }
        }
    }

    private func statCard(title: String, value: String, subtitle: String, color: Color, icon: String) -> some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .font(.system(size: 18))
                .foregroundColor(color)
                .frame(width: 36, height: 36)
                .background(color.opacity(0.15))
                .clipShape(Circle())

            VStack(alignment: .leading, spacing: 2) {
                Text(value)
                    .font(.system(size: 15, weight: .bold))
                Text(title)
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundColor(.secondary)
                    .lineLimit(1)
                Text(subtitle)
                    .font(.system(size: 10))
                    .foregroundColor(.secondary.opacity(0.7))
                    .lineLimit(1)
            }
            Spacer()
        }
        .frame(maxWidth: .infinity)
        .padding(12)
        .glassEffect(cornerRadius: 12)
    }

    // MARK: - Controls Bar

    private var controlsBar: some View {
        VStack(spacing: 10) {
            // Row 1: Dark Liquid Glass Filter Tabs (full width so labels never truncate or clash in dark mode)
            let totalIgnored = ignoredReusedGroups.count + ignoredWeakPasswords.count
            let tabs: [(tag: Int, title: String)] = {
                var list = [
                    (0, "All Issues"),
                    (1, "Reused (\(reusedGroups.count))"),
                    (2, "Weak (\(weakPasswords.count))"),
                    (3, "No 2FA (\(missing2FA.count))")
                ]
                if totalIgnored > 0 {
                    list.append((4, "Ignored (\(totalIgnored))"))
                }
                return list
            }()

            HStack(spacing: 4) {
                ForEach(tabs, id: \.tag) { tab in
                    let isSelected = selectedFilter == tab.tag
                    Button(action: {
                        withAnimation(.easeOut(duration: 0.16)) {
                            selectedFilter = tab.tag
                        }
                    }) {
                        Text(tab.title)
                            .font(.system(size: 11.5, weight: isSelected ? .semibold : .medium))
                            .foregroundColor(isSelected ? .white : .secondary)
                            .lineLimit(1)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(
                                RoundedRectangle(cornerRadius: 7, style: .continuous)
                                    .fill(isSelected ? LiquidGlassTheme.primaryAccent.opacity(0.24) : Color.clear)
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 7, style: .continuous)
                                            .stroke(isSelected ? LiquidGlassTheme.primaryAccent.opacity(0.45) : Color.clear, lineWidth: 1)
                                    )
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(4)
            .background(Color.black.opacity(0.24))
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .stroke(Color.white.opacity(0.08), lineWidth: 1)
            )
            .frame(maxWidth: .infinity)

            // Row 2: Search bar on its own row, full width
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass")
                    .foregroundColor(.secondary)
                    .font(.system(size: 12))
                TextField("Search security audit...", text: $searchText)
                    .textFieldStyle(.plain)
                    .font(.system(size: 13))

                if !searchText.isEmpty {
                    Button(action: { searchText = "" }) {
                        Image(systemName: "xmark.circle.fill")
                            .foregroundColor(.secondary)
                            .font(.system(size: 12))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 8))
            .frame(maxWidth: .infinity)
        }
    }

    // MARK: - Issues Content

    @ViewBuilder
    private var healthIssuesContent: some View {
        VStack(spacing: 20) {
            // Reused Passwords
            if (selectedFilter == 0 || selectedFilter == 1) && !reusedGroups.isEmpty {
                reusedPasswordsSection
            }

            // Weak Passwords
            if (selectedFilter == 0 || selectedFilter == 2) && !weakPasswords.isEmpty {
                weakPasswordsSection
            }

            // Missing 2FA
            if (selectedFilter == 3) && !missing2FA.isEmpty {
                missing2FASection
            }

            // Ignored Passwords
            if (selectedFilter == 4) && (!ignoredReusedGroups.isEmpty || !ignoredWeakPasswords.isEmpty) {
                ignoredPasswordsSection
            }
        }
    }

    // MARK: - Reused Passwords Section

    private var reusedPasswordsSection: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                Image(systemName: "exclamationmark.shield.fill")
                    .font(.system(size: 20))
                    .foregroundColor(Color.red.opacity(0.85))

                VStack(alignment: .leading, spacing: 2) {
                    Text("Critical Security Risk: Reused Passwords")
                        .font(.system(size: 12, weight: .bold))
                    Text("If one website suffers a data breach, attackers will attempt using this same password on your other accounts. Generate unique passwords for each service.")
                        .font(.system(size: 11))
                        .foregroundColor(.secondary)
                }
            }
            .padding(14)
            .background(Color.red.opacity(0.1))
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.red.opacity(0.25), lineWidth: 1)
            )

            ForEach(reusedGroups) { group in
                reusedGroupCard(group)
            }
        }
    }

    private func reusedGroupCard(_ group: ReusedPasswordGroup) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            // ── Group header ──
            HStack {
                HStack(spacing: 8) {
                    Image(systemName: "lock.fill")
                        .font(.system(size: 12))
                        .foregroundColor(LiquidGlassTheme.amberAccent)

                    Text("Shared across \(group.items.count) Logins")
                        .font(.system(size: 13, weight: .bold))
                }

                Spacer()

                // Password reveal pill
                HStack(spacing: 6) {
                    if revealedPasswordIds.contains(group.id) {
                        Text(group.password)
                            .font(.system(size: 11, weight: .medium, design: .monospaced))
                    } else {
                        Text("••••••••••••")
                            .font(.system(size: 11, design: .monospaced))
                    }

                    Button(action: {
                        if revealedPasswordIds.contains(group.id) {
                            revealedPasswordIds.remove(group.id)
                        } else {
                            revealedPasswordIds.insert(group.id)
                        }
                    }) {
                        Image(systemName: revealedPasswordIds.contains(group.id) ? "eye.slash" : "eye")
                            .font(.system(size: 10))
                            .foregroundColor(.secondary)
                    }
                    .buttonStyle(.plain)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 6))

                // ── Ignore button ──
                Button(action: {
                    lastIgnoredGroupId = group.id
                    _ = withAnimation(.easeOut(duration: 0.2)) {
                        vaultStore.ignoreReusedGroup(id: group.id)
                    }
                    statusMessage = "Group ignored. Moved to Ignored tab."
                }) {
                    Label("Ignore", systemImage: "eye.slash")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: false))

                // ── Merge button ──
                Button(action: {
                    groupToMerge = group
                }) {
                    Label("Merge", systemImage: "arrow.triangle.merge")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: true))
            }

            Divider().opacity(0.1)

            // ── Item rows ──
            VStack(spacing: 8) {
                ForEach(group.items) { item in
                    HStack(spacing: 12) {
                        FaviconView(
                            urls: item.urls,
                            title: item.title,
                            itemType: item.type,
                            size: 26
                        )

                        VStack(alignment: .leading, spacing: 2) {
                            Text(item.title)
                                .font(.system(size: 12, weight: .semibold))

                            HStack(spacing: 6) {
                                if let user = item.username, !user.isEmpty {
                                    Text(user)
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary)
                                }
                                if let url = item.urls.first, !url.isEmpty {
                                    Text("• \(url)")
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary.opacity(0.7))
                                        .lineLimit(1)
                                }
                            }
                        }
                        .contentShape(Rectangle())
                        .onTapGesture {
                            onSelectItem?(item.id)
                        }

                        Spacer()

                        if updatedItemId == item.id {
                            HStack(spacing: 4) {
                                Image(systemName: "checkmark.circle.fill")
                                Text("Updated!")
                            }
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundColor(LiquidGlassTheme.emeraldAccent)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 5)
                        } else {
                            Button(action: {
                                handleGenerateNewPassword(for: item)
                            }) {
                                Label("Generate New Password", systemImage: "sparkles")
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: true))
                        }
                    }
                    .padding(10)
                    .background(Color.black.opacity(0.2))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }
        }
        .padding(16)
        .glassEffect(cornerRadius: 14)
    }

    // MARK: - Weak Passwords Section

    private var weakPasswordsSection: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                Image(systemName: "exclamationmark.triangle.fill")
                    .foregroundColor(LiquidGlassTheme.amberAccent)
                    .font(.system(size: 13))
                Text("WEAK & SHORT PASSWORDS")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundColor(.secondary)
            }

            VStack(spacing: 8) {
                ForEach(weakPasswords) { weakItem in
                    HStack(spacing: 12) {
                        FaviconView(
                            urls: weakItem.item.urls,
                            title: weakItem.item.title,
                            itemType: weakItem.item.type,
                            size: 26
                        )

                        VStack(alignment: .leading, spacing: 2) {
                            Text(weakItem.item.title)
                                .font(.system(size: 12, weight: .semibold))

                            HStack(spacing: 6) {
                                if let user = weakItem.item.username, !user.isEmpty {
                                    Text(user)
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary)
                                }
                                Text("• \(weakItem.reason)")
                                    .font(.system(size: 10, weight: .semibold))
                                    .foregroundColor(LiquidGlassTheme.amberAccent)
                            }
                        }
                        .contentShape(Rectangle())
                        .onTapGesture {
                            onSelectItem?(weakItem.item.id)
                        }

                        Spacer()

                        HStack(spacing: 8) {
                            Button(action: {
                                lastIgnoredGroupId = weakItem.id
                                _ = withAnimation(.easeOut(duration: 0.2)) {
                                    vaultStore.ignoreHealthIssue(id: weakItem.id)
                                }
                                statusMessage = "Weak password issue ignored. Moved to Ignored tab."
                            }) {
                                Label("Ignore", systemImage: "eye.slash")
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: false))

                            if updatedItemId == weakItem.id {
                                HStack(spacing: 4) {
                                    Image(systemName: "checkmark.circle.fill")
                                    Text("Strengthened!")
                                }
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundColor(LiquidGlassTheme.emeraldAccent)
                                .padding(.horizontal, 10)
                                .padding(.vertical, 5)
                            } else {
                                Button(action: {
                                    handleGenerateNewPassword(for: weakItem.item)
                                }) {
                                    Label("Strengthen Password", systemImage: "bolt.shield.fill")
                                }
                                .buttonStyle(GlassCapsuleButton(isPrimary: true))
                            }
                        }
                    }
                    .padding(10)
                    .background(Color.black.opacity(0.2))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }
        }
        .padding(16)
        .glassEffect(cornerRadius: 14)
    }

    // MARK: - Missing 2FA Section

    private var missing2FASection: some View {
        VStack(alignment: .leading, spacing: 14) {
            // Header
            HStack(spacing: 8) {
                Image(systemName: "clock.badge.exclamationmark.fill")
                    .foregroundColor(Color.purple.opacity(0.85))
                    .font(.system(size: 13))
                Text("SUPPORTS AUTHENTICATOR APP — 2FA NOT ENABLED")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundColor(.secondary)
            }

            // Smart filter callout
            HStack(spacing: 10) {
                Image(systemName: "sparkles")
                    .font(.system(size: 12))
                    .foregroundColor(Color.purple.opacity(0.85))
                VStack(alignment: .leading, spacing: 2) {
                    Text("Smart Detection")
                        .font(.system(size: 11, weight: .semibold))
                    Text("Only showing services verified to support authenticator apps (TOTP). Other logins without 2FA are not listed as they may not offer it.")
                        .font(.system(size: 10))
                        .foregroundColor(.secondary)
                }
            }
            .padding(12)
            .background(Color.purple.opacity(0.08))
            .clipShape(RoundedRectangle(cornerRadius: 10))
            .overlay(
                RoundedRectangle(cornerRadius: 10)
                    .stroke(Color.purple.opacity(0.2), lineWidth: 1)
            )

            VStack(spacing: 8) {
                ForEach(missing2FA) { item2fa in
                    HStack(spacing: 12) {
                        FaviconView(
                            urls: item2fa.item.urls,
                            title: item2fa.item.title,
                            itemType: item2fa.item.type,
                            size: 28
                        )

                        VStack(alignment: .leading, spacing: 3) {
                            Text(item2fa.item.title)
                                .font(.system(size: 12, weight: .semibold))

                            HStack(spacing: 6) {
                                if let user = item2fa.item.username, !user.isEmpty {
                                    Text(user)
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary)
                                }
                                if let url = item2fa.item.urls.first, !url.isEmpty {
                                    Text("·")
                                        .foregroundColor(.secondary.opacity(0.4))
                                    Text(url)
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary.opacity(0.7))
                                        .lineLimit(1)
                                }
                            }

                            // Support type badge
                            HStack(spacing: 4) {
                                Image(systemName: item2fa.supportType == .totpAndHardware
                                      ? "key.2.on.ring.fill" : "qrcode")
                                    .font(.system(size: 9))
                                Text(item2fa.supportType.rawValue)
                                    .font(.system(size: 9, weight: .semibold))
                            }
                            .foregroundColor(Color.purple.opacity(0.9))
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(Color.purple.opacity(0.12))
                            .clipShape(Capsule())
                        }
                        .contentShape(Rectangle())
                        .onTapGesture {
                            onSelectItem?(item2fa.item.id)
                        }

                        Spacer()

                        // Enable 2FA button — links directly to service settings when available
                        if let setupUrl = item2fa.setupUrl, let url = URL(string: setupUrl) {
                            Button(action: {
                                NSWorkspace.shared.open(url)
                                onEnable2FA?(item2fa.item.id)
                            }) {
                                Label("Enable 2FA", systemImage: "arrow.up.right.square.fill")
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: true))
                        } else {
                            Button(action: {
                                onEnable2FA?(item2fa.item.id)
                            }) {
                                HStack(spacing: 4) {
                                    Image(systemName: "shield.slash")
                                        .font(.system(size: 10))
                                    Text("Add 2FA")
                                        .font(.system(size: 11, weight: .medium))
                                }
                            }
                            .buttonStyle(GlassCapsuleButton(isPrimary: false))
                        }
                    }
                    .padding(10)
                    .background(Color.black.opacity(0.2))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }
        }
        .padding(16)
        .glassEffect(cornerRadius: 14)
    }

    // MARK: - Ignored Passwords Section

    private var ignoredPasswordsSection: some View {
        VStack(alignment: .leading, spacing: 18) {
            if !ignoredReusedGroups.isEmpty {
                VStack(alignment: .leading, spacing: 12) {
                    HStack(spacing: 8) {
                        Image(systemName: "eye.slash.fill")
                            .foregroundColor(.secondary)
                            .font(.system(size: 13))
                        Text("IGNORED REUSED PASSWORD GROUPS")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundColor(.secondary)
                    }

                    ForEach(ignoredReusedGroups) { group in
                        ignoredGroupCard(group)
                    }
                }
            }

            if !ignoredWeakPasswords.isEmpty {
                VStack(alignment: .leading, spacing: 12) {
                    HStack(spacing: 8) {
                        Image(systemName: "shield.slash.fill")
                            .foregroundColor(.secondary)
                            .font(.system(size: 13))
                        Text("IGNORED WEAK PASSWORDS")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundColor(.secondary)
                    }

                    VStack(spacing: 8) {
                        ForEach(ignoredWeakPasswords) { weakItem in
                            ignoredWeakPasswordCard(weakItem)
                        }
                    }
                }
            }
        }
    }

    private func ignoredWeakPasswordCard(_ weakItem: WeakPasswordItem) -> some View {
        HStack(spacing: 12) {
            FaviconView(
                urls: weakItem.item.urls,
                title: weakItem.item.title,
                itemType: weakItem.item.type,
                size: 28
            )

            VStack(alignment: .leading, spacing: 2) {
                Text(weakItem.item.title)
                    .font(.system(size: 12, weight: .semibold))

                HStack(spacing: 6) {
                    if let user = weakItem.item.username, !user.isEmpty {
                        Text(user)
                            .font(.system(size: 10))
                            .foregroundColor(.secondary)
                    }
                    Text("• \(weakItem.reason) (Ignored)")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundColor(.secondary)
                }
            }

            Spacer()

            Button(action: {
                _ = withAnimation(.easeOut(duration: 0.2)) {
                    vaultStore.unignoreHealthIssue(id: weakItem.id)
                }
                statusMessage = "Restored password to active audit list."
            }) {
                Label("Unignore", systemImage: "eye")
            }
            .buttonStyle(GlassCapsuleButton(isPrimary: true))
        }
        .padding(12)
        .background(Color.black.opacity(0.2))
        .clipShape(RoundedRectangle(cornerRadius: 10))
    }

    private func ignoredGroupCard(_ group: ReusedPasswordGroup) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                HStack(spacing: 8) {
                    Image(systemName: "lock.slash.fill")
                        .font(.system(size: 12))
                        .foregroundColor(.secondary)

                    Text("Shared across \(group.items.count) Logins (Ignored)")
                        .font(.system(size: 13, weight: .bold))
                }

                Spacer()

                // Password reveal pill
                HStack(spacing: 6) {
                    if revealedPasswordIds.contains(group.id) {
                        Text(group.password)
                            .font(.system(size: 11, weight: .medium, design: .monospaced))
                    } else {
                        Text("••••••••••••")
                            .font(.system(size: 11, design: .monospaced))
                    }

                    Button(action: {
                        if revealedPasswordIds.contains(group.id) {
                            revealedPasswordIds.remove(group.id)
                        } else {
                            revealedPasswordIds.insert(group.id)
                        }
                    }) {
                        Image(systemName: revealedPasswordIds.contains(group.id) ? "eye.slash" : "eye")
                            .font(.system(size: 10))
                            .foregroundColor(.secondary)
                    }
                    .buttonStyle(.plain)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 6))

                // ── Unignore button ──
                Button(action: {
                    _ = withAnimation(.easeOut(duration: 0.2)) {
                        vaultStore.unignoreReusedGroup(id: group.id)
                    }
                    statusMessage = "Restored group to active audit list."
                }) {
                    Label("Unignore", systemImage: "eye")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: true))

                // ── Merge button ──
                Button(action: {
                    groupToMerge = group
                }) {
                    Label("Merge", systemImage: "arrow.triangle.merge")
                }
                .buttonStyle(GlassCapsuleButton(isPrimary: false))
            }

            Divider().opacity(0.1)

            // Item rows
            VStack(spacing: 8) {
                ForEach(group.items) { item in
                    HStack(spacing: 12) {
                        FaviconView(
                            urls: item.urls,
                            title: item.title,
                            itemType: item.type,
                            size: 26
                        )

                        VStack(alignment: .leading, spacing: 2) {
                            Text(item.title)
                                .font(.system(size: 12, weight: .semibold))

                            HStack(spacing: 6) {
                                if let user = item.username, !user.isEmpty {
                                    Text(user)
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary)
                                }
                                if let url = item.urls.first, !url.isEmpty {
                                    Text("• \(url)")
                                        .font(.system(size: 10))
                                        .foregroundColor(.secondary.opacity(0.7))
                                        .lineLimit(1)
                                }
                            }
                        }

                        Spacer()
                    }
                    .padding(10)
                    .background(Color.black.opacity(0.2))
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }
        }
        .padding(16)
        .glassEffect(cornerRadius: 14)
    }

    // MARK: - Actions

    private func handleGenerateNewPassword(for item: VaultItem) {
        var updated = item
        let newPass = DuplicateDetectorService.shared.generateSecurePassword(length: 22)
        updated.password = newPass
        updated.updatedAt = ISO8601DateFormatter().string(from: Date())
        onSaveItem?(updated)

        updatedItemId = item.id
        statusMessage = "Generated strong, unique 22-character password for \"\(item.title)\"!"

        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
            if updatedItemId == item.id {
                updatedItemId = nil
            }
        }
    }

    /// Merges all items in a reused-password group into the first item.
    /// - Same fields (password, title, type): kept from the primary item unchanged.
    /// - Different fields (URLs, tags, notes, username): combined/merged.
    /// - Remaining items: moved to Trash.
    private func handleMergeGroup(_ group: ReusedPasswordGroup) {
        guard group.items.count >= 2 else { return }

        // Use the smartMerge engine to combine common fields and consolidate differing ones
        let (merged, trashedIds) = DuplicateDetectorService.shared.smartMerge(items: group.items)

        // 1. Immediately update the in-memory items binding so UI updates without delay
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

        // 2. Persist changes to disk via VaultStore
        VaultStore.shared.saveItem(merged)
        for id in trashedIds {
            VaultStore.shared.moveToTrash(id: id)
        }

        // 3. Mark this group as ignored/handled in local state
        _ = withAnimation(.easeOut(duration: 0.25)) {
            vaultStore.ignoreReusedGroup(id: group.id)
        }

        statusMessage = "Merged \(group.items.count) logins into \"\(merged.title)\". Combined: \(merged.urls.count) URLs · \(merged.tags.count) tags. Duplicates moved to Trash."
    }

    private var emptyHealthStateView: some View {
        VStack(spacing: 12) {
            if selectedFilter == 4 {
                Image(systemName: "eye.fill")
                    .font(.system(size: 42))
                    .foregroundColor(.secondary)

                Text("No Ignored Issues")
                    .font(.system(size: 16, weight: .bold))

                Text("You haven't ignored any reused or weak password issues.")
                    .font(.system(size: 12))
                    .foregroundColor(.secondary)
            } else {
                Image(systemName: "checkmark.shield.fill")
                    .font(.system(size: 42))
                    .foregroundColor(LiquidGlassTheme.emeraldAccent)

                Text("Your Vault is in Great Health!")
                    .font(.system(size: 16, weight: .bold))

                Text("No reused or weak passwords detected. All your accounts use strong, unique credentials.")
                    .font(.system(size: 12))
                    .foregroundColor(.secondary)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: 400)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 48)
        .glassEffect(cornerRadius: 14)
    }
}
