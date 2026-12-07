import SwiftUI
import UIKit

public struct ItemDetailView: View {
    @EnvironmentObject var vaultStore: MobileVaultStore
    @EnvironmentObject var lanClient: LanSyncClient
    @Environment(\.dismiss) private var dismiss

    public let item: VaultItem

    @State private var revealPassword: Bool = false
    @State private var showEditSheet: Bool = false
    @State private var totpResult: TOTPResult? = nil
    @State private var copiedLabel: String? = nil

    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var currentItem: VaultItem {
        vaultStore.items.first(where: { $0.id == item.id }) ?? item
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack(spacing: 14) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(KloakTheme.purpleAccent.opacity(0.22))
                            .frame(width: 52, height: 52)
                        Text(String(currentItem.title.prefix(2)).uppercased())
                            .font(.title3.bold())
                            .foregroundColor(KloakTheme.purpleAccent)
                    }
                    VStack(alignment: .leading, spacing: 4) {
                        Text(currentItem.title)
                            .font(.title2.bold())
                        if let firstUrl = currentItem.urls.first {
                            Text(firstUrl)
                                .font(.caption)
                                .foregroundColor(.secondary)
                        }
                    }
                    Spacer()
                }
                .padding(16)
                .kloakCard()

                if let username = currentItem.username, !username.isEmpty {
                    fieldCard(label: "USERNAME / EMAIL", value: username, copyTag: "Username")
                }

                if let password = currentItem.password, !password.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("PASSWORD")
                            .font(.caption2.bold())
                            .foregroundColor(.secondary)
                        HStack {
                            Text(revealPassword ? password : String(repeating: "•", count: min(16, max(8, password.count))))
                                .font(.system(.body, design: .monospaced))
                                .textSelection(.enabled)
                            Spacer()
                            Button(action: { revealPassword.toggle() }) {
                                Image(systemName: revealPassword ? "eye.slash" : "eye")
                            }
                            Button(action: { copyValue(password, label: "Password") }) {
                                Image(systemName: copiedLabel == "Password" ? "checkmark" : "doc.on.doc")
                                    .foregroundColor(copiedLabel == "Password" ? KloakTheme.emeraldAccent : KloakTheme.purpleAccent)
                            }
                        }
                    }
                    .padding(16)
                    .kloakCard()
                }

                if let secret = currentItem.totpSecret, !secret.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text("2FA CODE")
                                .font(.caption2.bold())
                                .foregroundColor(.secondary)
                            Spacer()
                            if let totp = totpResult {
                                Text("\(totp.secondsRemaining)s")
                                    .font(.caption.monospacedDigit())
                                    .foregroundColor(totp.secondsRemaining <= 5 ? KloakTheme.roseAccent : KloakTheme.emeraldAccent)
                            }
                        }
                        HStack {
                            Text(formattedTotp)
                                .font(.system(size: 28, weight: .bold, design: .monospaced))
                                .foregroundColor(KloakTheme.emeraldAccent)
                            Spacer()
                            Button(action: {
                                if let code = totpResult?.token {
                                    copyValue(code, label: "2FA Code")
                                }
                            }) {
                                Label(copiedLabel == "2FA Code" ? "Copied" : "Copy 2FA", systemImage: "doc.on.doc")
                                    .font(.caption.weight(.semibold))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(KloakTheme.emeraldAccent.opacity(0.18))
                                    .clipShape(Capsule())
                            }
                        }
                    }
                    .padding(16)
                    .kloakCard()
                }

                if !currentItem.urls.isEmpty {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("WEBSITES & APPS")
                            .font(.caption2.bold())
                            .foregroundColor(.secondary)
                        ForEach(currentItem.urls, id: \.self) { url in
                            Text(url)
                                .font(.callout)
                                .foregroundColor(KloakTheme.blueAccent)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(16)
                    .kloakCard()
                }

                if let notes = currentItem.notes, !notes.isEmpty {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("NOTES")
                            .font(.caption2.bold())
                            .foregroundColor(.secondary)
                        Text(notes)
                            .font(.body)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(16)
                    .kloakCard()
                }
            }
            .padding(16)
        }
        .background(KloakTheme.obsidianBg.ignoresSafeArea())
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Edit") { showEditSheet = true }
            }
        }
        .sheet(isPresented: $showEditSheet) {
            AddEditItemView(existingItem: currentItem)
        }
        .onAppear { refreshTotp() }
        .onReceive(timer) { _ in refreshTotp() }
    }

    private func fieldCard(label: String, value: String, copyTag: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label)
                .font(.caption2.bold())
                .foregroundColor(.secondary)
            HStack {
                Text(value)
                    .font(.body)
                    .textSelection(.enabled)
                Spacer()
                Button(action: { copyValue(value, label: copyTag) }) {
                    Image(systemName: copiedLabel == copyTag ? "checkmark" : "doc.on.doc")
                        .foregroundColor(copiedLabel == copyTag ? KloakTheme.emeraldAccent : KloakTheme.purpleAccent)
                }
            }
        }
        .padding(16)
        .kloakCard()
    }

    private var formattedTotp: String {
        guard let token = totpResult?.token else { return "------" }
        if token.count == 6 {
            return "\(token.prefix(3)) \(token.suffix(3))"
        }
        return token
    }

    private func refreshTotp() {
        if let secret = currentItem.totpSecret, !secret.isEmpty {
            totpResult = TOTPEngine.shared.generate(secretBase32: secret)
        }
    }

    private func copyValue(_ value: String, label: String) {
        UIPasteboard.general.string = value
        copiedLabel = label
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
            if copiedLabel == label { copiedLabel = nil }
        }
    }
}
