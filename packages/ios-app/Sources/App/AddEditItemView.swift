import SwiftUI

public struct AddEditItemView: View {
    @EnvironmentObject var vaultStore: MobileVaultStore
    @EnvironmentObject var lanClient: LanSyncClient
    @Environment(\.dismiss) private var dismiss

    public let existingItem: VaultItem?

    @State private var title: String
    @State private var username: String
    @State private var password: String
    @State private var website: String
    @State private var totpSecret: String
    @State private var notes: String
    @State private var favorite: Bool

    public init(existingItem: VaultItem?) {
        self.existingItem = existingItem
        _title = State(initialValue: existingItem?.title ?? "")
        _username = State(initialValue: existingItem?.username ?? "")
        _password = State(initialValue: existingItem?.password ?? "")
        _website = State(initialValue: existingItem?.urls.first ?? "")
        _totpSecret = State(initialValue: existingItem?.totpSecret ?? "")
        _notes = State(initialValue: existingItem?.notes ?? "")
        _favorite = State(initialValue: existingItem?.favorite ?? false)
    }

    public var body: some View {
        NavigationStack {
            Form {
                Section("Account Details") {
                    TextField("Title (e.g. GitHub)", text: $title)
                    TextField("Username or Email", text: $username)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    TextField("Password", text: $password)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Toggle("Favorite", isOn: $favorite)
                }

                Section("Website & 2FA") {
                    TextField("https://example.com", text: $website)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.URL)
                    TextField("TOTP Secret (Base32 optional)", text: $totpSecret)
                        .textInputAutocapitalization(.characters)
                        .autocorrectionDisabled()
                }

                Section("Notes") {
                    TextEditor(text: $notes)
                        .frame(minHeight: 90)
                }
            }
            .navigationTitle(existingItem == nil ? "New Credential" : "Edit Credential")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { save() }
                        .disabled(title.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
        }
    }

    private func save() {
        let now = VaultSyncMerge.formatISODate()
        let cleanedSite = website.trimmingCharacters(in: .whitespacesAndNewlines)
        var urls = existingItem?.urls ?? []
        if !cleanedSite.isEmpty {
            let normalized = cleanedSite.contains("://") ? cleanedSite : "https://\(cleanedSite)"
            urls = [normalized] + urls.dropFirst()
        }

        var item = existingItem ?? VaultItem(
            id: UUID().uuidString.lowercased(),
            type: .login,
            title: title.trimmingCharacters(in: .whitespacesAndNewlines),
            urls: urls,
            createdAt: now,
            updatedAt: now
        )
        item.title = title.trimmingCharacters(in: .whitespacesAndNewlines)
        item.username = username.isEmpty ? nil : username
        item.password = password.isEmpty ? nil : password
        item.urls = urls
        item.totpSecret = totpSecret.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : totpSecret.trimmingCharacters(in: .whitespacesAndNewlines)
        item.notes = notes.isEmpty ? nil : notes
        item.favorite = favorite
        item.updatedAt = now

        vaultStore.saveItem(item)
        if lanClient.pairedMac != nil {
            Task { try? await lanClient.syncNow() }
        }
        dismiss()
    }
}
