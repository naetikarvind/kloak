import SwiftUI

@main
public struct KloakMobileApp: App {
    @StateObject private var vaultStore = MobileVaultStore.shared
    @StateObject private var lanClient = LanSyncClient.shared

    public init() {}

    public var body: some Scene {
        WindowGroup {
            RootContainerView()
                .environmentObject(vaultStore)
                .environmentObject(lanClient)
                .preferredColorScheme(.dark)
                .tint(KloakTheme.purpleAccent)
                .onOpenURL { url in
                    if url.scheme == "kloak-pair" {
                        Task {
                            try? await lanClient.pairWithUriString(url.absoluteString)
                        }
                    }
                }
        }
    }
}

public struct RootContainerView: View {
    @EnvironmentObject var vaultStore: MobileVaultStore
    @EnvironmentObject var lanClient: LanSyncClient
    @State private var selectedTab: Int = 0
    @State private var showPairingSheet: Bool = false

    public var body: some View {
        Group {
            if vaultStore.isUnlocked {
                TabView(selection: $selectedTab) {
                    VaultListView()
                        .tabItem {
                            Label("Vault", systemImage: "lock.shield.fill")
                        }
                        .tag(0)

                    GeneratorView()
                        .tabItem {
                            Label("Generator", systemImage: "dice.fill")
                        }
                        .tag(1)

                    LanSyncView()
                        .tabItem {
                            Label("LAN Sync", systemImage: "wifi")
                        }
                        .tag(2)
                }
            } else {
                UnlockView(showPairingSheet: $showPairingSheet)
                    .sheet(isPresented: $showPairingSheet) {
                        NavigationStack {
                            LanSyncView()
                                .toolbar {
                                    ToolbarItem(placement: .cancellationAction) {
                                        Button("Done") { showPairingSheet = false }
                                    }
                                }
                        }
                    }
            }
        }
        .onAppear {
            lanClient.startDiscovery()
            if lanClient.pairedMac != nil {
                Task {
                    try? await lanClient.syncNow()
                }
            }
        }
    }
}
