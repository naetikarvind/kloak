import SwiftUI
import UIKit

public struct VaultListView: View {
    @EnvironmentObject var vaultStore: MobileVaultStore
    @EnvironmentObject var lanClient: LanSyncClient

    @State private var searchText: String = ""
    @State private var filterMode: FilterMode = .all
    @State private var showAddSheet: Bool = false
    @State private var toastMessage: String? = nil

    public enum FilterMode: String, CaseIterable {
        case all = "All"
        case favorites = "Favorites"
        case totp = "2FA"
        case trash = "Trash"
    }

    private var filteredItems: [VaultItem] {
        let base = vaultStore.items.filter { item in
            switch filterMode {
            case .all: return !item.trashed
            case .favorites: return !item.trashed && item.favorite
            case .totp: return !item.trashed && !(item.totpSecret ?? "").isEmpty
            case .trash: return item.trashed
            }
        }
        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !q.isEmpty else { return base }
        return base.filter { item in
            item.title.lowercased().contains(q) ||
            (item.username ?? "").lowercased().contains(q) ||
            item.urls.contains { $0.lowercased().contains(q) }
        }
    }

    public var body: some View {
        NavigationStack {
            ZStack {
                KloakTheme.obsidianBg.ignoresSafeArea()

                VStack(spacing: 0) {
                    if vaultStore.metadata.hasPendingChanges {
                        HStack(spacing: 8) {
                            Image(systemName: "arrow.triangle.2.circlepath")
                                .foregroundColor(KloakTheme.amberAccent)
                            Text("Offline edits pending LAN sync")
                                .font(.caption.weight(.semibold))
                            Spacer()
                            if lanClient.pairedMac != nil {
                                Button("Sync Now") {
                                    Task { try? await lanClient.syncNow() }
                                }
                                .font(.caption.weight(.bold))
                            }
                        }
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(KloakTheme.amberAccent.opacity(0.14))
                    }

                    Picker("Filter", selection: $filterMode) {
                        ForEach(FilterMode.allCases, id: \.self) { mode in
                            Text(mode.rawValue).tag(mode)
                        }
                    }
                    .pickerStyle(.segmented)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)

                    List {
                        ForEach(filteredItems) { item in
                            NavigationLink(destination: ItemDetailView(item: item)) {
                                VaultItemRow(item: item)
                            }
                            .listRowBackground(KloakTheme.cardBg.opacity(0.75))
                            .swipeActions(edge: .trailing) {
                                if item.trashed {
                                    Button("Delete", role: .destructive) {
                                        vaultStore.deletePermanently(id: item.id)
                                    }
                                    Button("Restore") {
                                        vaultStore.restoreItem(id: item.id)
                                    }.tint(KloakTheme.emeraldAccent)
                                } else {
                                    Button("Trash", role: .destructive) {
                                        vaultStore.moveToTrash(id: item.id)
                                    }
                                }
                            }
                            .swipeActions(edge: .leading) {
                                if let pw = item.password, !pw.isEmpty {
                                    Button("Copy Pass") {
                                        UIPasteboard.general.string = pw
                                        showToast("Password copied")
                                    }.tint(KloakTheme.purpleAccent)
                                }
                            }
                        }
                    }
                    .listStyle(.insetGrouped)
                    .scrollContentBackground(.hidden)
                    .searchable(text: $searchText, prompt: "Search logins, emails, or URLs...")
                    .refreshable {
                        if lanClient.pairedMac != nil {
                            try? await lanClient.syncNow()
                        }
                    }
                }

                if let toast = toastMessage {
                    VStack {
                        Spacer()
                        Text(toast)
                            .font(.footnote.weight(.semibold))
                            .padding(.horizontal, 16)
                            .padding(.vertical, 10)
                            .background(.ultraThinMaterial)
                            .clipShape(Capsule())
                            .padding(.bottom, 24)
                    }
                }
            }
            .navigationTitle("Kloak Vault (\(filteredItems.count))")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(action: { vaultStore.lock() }) {
                        Image(systemName: "lock.fill")
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button(action: { showAddSheet = true }) {
                        Image(systemName: "plus")
                    }
                }
            }
            .sheet(isPresented: $showAddSheet) {
                AddEditItemView(existingItem: nil)
            }
        }
    }

    private func showToast(_ msg: String) {
        toastMessage = msg
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.8) {
            if toastMessage == msg { toastMessage = nil }
        }
    }
}

private struct VaultItemRow: View {
    let item: VaultItem

    var body: some View {
        HStack(spacing: 12) {
            ZStack {
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(KloakTheme.purpleAccent.opacity(0.18))
                    .frame(width: 38, height: 38)
                Text(String(item.title.prefix(1)).uppercased())
                    .font(.headline.bold())
                    .foregroundColor(KloakTheme.purpleAccent)
            }

            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 5) {
                    Text(item.title)
                        .font(.body.weight(.semibold))
                        .lineLimit(1)
                    if item.favorite {
                        Image(systemName: "star.fill")
                            .font(.caption2)
                            .foregroundColor(KloakTheme.amberAccent)
                    }
                }
                Text(item.username ?? item.urls.first ?? item.type.rawValue)
                    .font(.caption)
                    .foregroundColor(.secondary)
                    .lineLimit(1)
            }

            Spacer()

            if !(item.totpSecret ?? "").isEmpty {
                Image(systemName: "timer")
                    .font(.caption)
                    .foregroundColor(KloakTheme.emeraldAccent)
            }
        }
        .padding(.vertical, 3)
    }
}
