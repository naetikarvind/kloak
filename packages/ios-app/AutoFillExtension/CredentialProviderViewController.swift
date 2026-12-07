import AuthenticationServices
import LocalAuthentication
import SwiftUI
import UIKit

@MainActor
public final class CredentialProviderViewController: ASCredentialProviderViewController {
    private var currentServiceIdentifiers: [ASCredentialServiceIdentifier] = []

    public override func prepareCredentialList(for serviceIdentifiers: [ASCredentialServiceIdentifier]) {
        self.currentServiceIdentifiers = serviceIdentifiers
        embedPickerUI(preferredRecordId: nil)
    }

    public override func provideCredentialWithoutUserInteraction(for credentialIdentity: ASPasswordCredentialIdentity) {
        extensionContext.cancelRequest(withError: NSError(
            domain: ASExtensionErrorDomain,
            code: ASExtensionError.userInteractionRequired.rawValue
        ))
    }

    public override func prepareInterfaceToProvideCredential(for credentialIdentity: ASPasswordCredentialIdentity) {
        self.currentServiceIdentifiers = [credentialIdentity.serviceIdentifier]
        embedPickerUI(preferredRecordId: credentialIdentity.recordIdentifier)
    }

    private func embedPickerUI(preferredRecordId: String?) {
        children.forEach { child in
            child.willMove(toParent: nil)
            child.view.removeFromSuperview()
            child.removeFromParent()
        }

        let view = AutoFillPickerView(
            serviceIdentifiers: currentServiceIdentifiers,
            preferredRecordId: preferredRecordId,
            onSelect: { [weak self] item in
                self?.completeAutoFill(with: item)
            },
            onCancel: { [weak self] in
                self?.extensionContext.cancelRequest(withError: NSError(
                    domain: ASExtensionErrorDomain,
                    code: ASExtensionError.userCanceled.rawValue
                ))
            }
        )

        let host = UIHostingController(rootView: view)
        addChild(host)
        host.view.translatesAutoresizingMaskIntoConstraints = false
        self.view.addSubview(host.view)
        NSLayoutConstraint.activate([
            host.view.topAnchor.constraint(equalTo: self.view.topAnchor),
            host.view.bottomAnchor.constraint(equalTo: self.view.bottomAnchor),
            host.view.leadingAnchor.constraint(equalTo: self.view.leadingAnchor),
            host.view.trailingAnchor.constraint(equalTo: self.view.trailingAnchor)
        ])
        host.didMove(toParent: self)
    }

    private func completeAutoFill(with item: VaultItem) {
        if let totpSecret = item.totpSecret, !totpSecret.isEmpty,
           let generated = TOTPEngine.shared.generate(secretBase32: totpSecret) {
            UIPasteboard.general.string = generated.token
        }
        let credential = ASPasswordCredential(
            user: item.username ?? "",
            password: item.password ?? ""
        )
        extensionContext.completeRequest(withSelectedCredential: credential, completionHandler: nil)
    }
}

private struct AutoFillPickerView: View {
    let serviceIdentifiers: [ASCredentialServiceIdentifier]
    let preferredRecordId: String?
    let onSelect: (VaultItem) -> Void
    let onCancel: () -> Void

    @StateObject private var store = MobileVaultStore.shared
    @State private var searchText: String = ""
    @State private var masterPassword: String = ""

    private var rankedItems: [(item: VaultItem, score: Int)] {
        let base = DomainMatcher.rankItems(for: serviceIdentifiers, in: store.items)
        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !q.isEmpty else { return base }
        return base.filter { entry in
            entry.item.title.lowercased().contains(q) ||
            (entry.item.username ?? "").lowercased().contains(q) ||
            entry.item.urls.contains { $0.lowercased().contains(q) }
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                Color(red: 0.04, green: 0.04, blue: 0.06).ignoresSafeArea()

                if !store.hasVault {
                    VStack(spacing: 12) {
                        Image(systemName: "qrcode.viewfinder")
                            .font(.largeTitle)
                            .foregroundColor(.purple)
                        Text("No Kloak Vault Synced")
                            .font(.headline)
                        Text("Open the Kloak app and pair with your Mac over local Wi-Fi first.")
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 28)
                    }
                } else if !store.isUnlocked {
                    VStack(spacing: 16) {
                        Image(systemName: "faceid")
                            .font(.system(size: 44))
                            .foregroundColor(.purple)
                        Text("Unlock Kloak AutoFill")
                            .font(.title3.bold())
                        SecureField("Master Password", text: $masterPassword)
                            .padding(12)
                            .background(Color.white.opacity(0.08))
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                            .padding(.horizontal, 24)
                        Button("Unlock with Password") {
                            Task {
                                if await store.unlock(masterPassword: masterPassword) {
                                    masterPassword = ""
                                    autoSelectPreferredIfNeeded()
                                }
                            }
                        }
                        .buttonStyle(.borderedProminent)

                        if store.hasBiometricKeyAvailable {
                            Button("Unlock with Face ID") {
                                Task {
                                    if await store.unlockWithBiometrics(reason: "Unlock Kloak to autofill credentials") {
                                        autoSelectPreferredIfNeeded()
                                    }
                                }
                            }
                            .buttonStyle(.bordered)
                        }
                        if let err = store.lastError {
                            Text(err).font(.caption).foregroundColor(.red)
                        }
                    }
                } else {
                    List {
                        ForEach(rankedItems, id: \.item.id) { entry in
                            Button(action: { onSelect(entry.item) }) {
                                HStack {
                                    VStack(alignment: .leading, spacing: 3) {
                                        HStack(spacing: 6) {
                                            Text(entry.item.title)
                                                .font(.body.weight(.semibold))
                                                .foregroundColor(.white)
                                            if entry.score >= 75 {
                                                Text("Match")
                                                    .font(.caption2.bold())
                                                    .padding(.horizontal, 6)
                                                    .padding(.vertical, 2)
                                                    .background(Color.green.opacity(0.22))
                                                    .foregroundColor(.green)
                                                    .clipShape(Capsule())
                                            }
                                        }
                                        Text(entry.item.username ?? entry.item.urls.first ?? "")
                                            .font(.caption)
                                            .foregroundColor(.secondary)
                                    }
                                    Spacer()
                                    if !(entry.item.totpSecret ?? "").isEmpty {
                                        Text("2FA")
                                            .font(.caption2.bold())
                                            .padding(.horizontal, 6)
                                            .padding(.vertical, 3)
                                            .background(Color.purple.opacity(0.24))
                                            .foregroundColor(.purple)
                                            .clipShape(Capsule())
                                    }
                                }
                            }
                        }
                    }
                    .listStyle(.plain)
                    .searchable(text: $searchText, prompt: "Search Kloak credentials...")
                }
            }
            .preferredColorScheme(.dark)
            .navigationTitle("Kloak AutoFill")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel", action: onCancel)
                }
            }
            .task {
                store.refreshFromDiskState()
                if store.hasVault && !store.isUnlocked && store.hasBiometricKeyAvailable {
                    if await store.unlockWithBiometrics(reason: "Unlock Kloak to autofill credentials") {
                        autoSelectPreferredIfNeeded()
                    }
                } else if store.isUnlocked {
                    autoSelectPreferredIfNeeded()
                }
            }
        }
    }

    private func autoSelectPreferredIfNeeded() {
        guard let preferred = preferredRecordId,
              let match = store.items.first(where: { $0.id == preferred && !$0.trashed }) else { return }
        onSelect(match)
    }
}
