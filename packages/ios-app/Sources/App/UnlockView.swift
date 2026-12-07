import SwiftUI

public struct UnlockView: View {
    @EnvironmentObject var vaultStore: MobileVaultStore
    @EnvironmentObject var lanClient: LanSyncClient
    @Binding var showPairingSheet: Bool

    @State private var password: String = ""
    @State private var confirmPassword: String = ""
    @State private var isCreatingLocal: Bool = false
    @State private var isWorking: Bool = false

    public var body: some View {
        ZStack {
            KloakTheme.obsidianBg.ignoresSafeArea()

            RadialGradient(
                colors: [KloakTheme.purpleAccent.opacity(0.22), Color.clear],
                center: .top,
                startRadius: 20,
                endRadius: 420
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(spacing: 24) {
                    Spacer(minLength: 28)

                    ZStack {
                        RoundedRectangle(cornerRadius: 24, style: .continuous)
                            .fill(LinearGradient(
                                colors: [KloakTheme.purpleAccent, KloakTheme.blueAccent],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            ))
                            .frame(width: 76, height: 76)
                        Image(systemName: "shield.lefthalf.filled")
                            .font(.system(size: 36, weight: .bold))
                            .foregroundColor(.white)
                    }
                    .shadow(color: KloakTheme.purpleAccent.opacity(0.4), radius: 20, y: 8)

                    VStack(spacing: 6) {
                        Text("Kloak Mobile")
                            .font(.system(size: 28, weight: .bold))
                        Text(vaultStore.hasVault
                             ? "Offline Zero-Knowledge Vault + System AutoFill"
                             : "Pair with Kloak on Mac over Wi-Fi or initialize locally")
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 24)
                    }

                    if vaultStore.hasVault && !isCreatingLocal {
                        unlockCard
                    } else if isCreatingLocal {
                        createLocalCard
                    } else {
                        onboardingCard
                    }

                    if let err = vaultStore.lastError, !err.isEmpty {
                        Text(err)
                            .font(.footnote.weight(.medium))
                            .foregroundColor(KloakTheme.roseAccent)
                            .padding(.horizontal, 16)
                    }

                    if let mac = lanClient.pairedMac {
                        HStack(spacing: 8) {
                            Circle()
                                .fill(KloakTheme.emeraldAccent)
                                .frame(width: 8, height: 8)
                            Text("Paired with \(mac.deviceName)")
                                .font(.caption)
                                .foregroundColor(.secondary)
                        }
                        .padding(.top, 4)
                    }
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 32)
            }
        }
        .task {
            if vaultStore.hasVault && vaultStore.hasBiometricKeyAvailable {
                _ = await vaultStore.unlockWithBiometrics()
            }
        }
    }

    private var unlockCard: some View {
        VStack(spacing: 14) {
            SecureField("Master Password", text: $password)
                .textFieldStyle(.plain)
                .padding(14)
                .background(Color.white.opacity(0.06))
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .submitLabel(.go)
                .onSubmit { performUnlock() }

            Button(action: performUnlock) {
                HStack {
                    if isWorking { ProgressView().tint(.white) }
                    Text("Unlock Vault")
                        .fontWeight(.semibold)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(KloakTheme.purpleAccent)
                .foregroundColor(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .disabled(isWorking || password.isEmpty)

            if vaultStore.hasBiometricKeyAvailable {
                Button(action: {
                    Task { _ = await vaultStore.unlockWithBiometrics() }
                }) {
                    Label("Unlock with Face ID / Touch ID", systemImage: "faceid")
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .background(Color.white.opacity(0.08))
                        .foregroundColor(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
            }

            Divider().opacity(0.15)

            Button(action: { showPairingSheet = true }) {
                Label("LAN Sync & Mac Pairing", systemImage: "qrcode.viewfinder")
                    .font(.subheadline.weight(.medium))
            }
        }
        .padding(18)
        .kloakCard()
    }

    private var onboardingCard: some View {
        VStack(spacing: 14) {
            Button(action: { showPairingSheet = true }) {
                Label("Pair with Mac via QR / LAN", systemImage: "qrcode.viewfinder")
                    .fontWeight(.semibold)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(KloakTheme.purpleAccent)
                    .foregroundColor(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            Button(action: { isCreatingLocal = true }) {
                Text("Create Standalone Offline Vault")
                    .font(.subheadline.weight(.medium))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(Color.white.opacity(0.08))
                    .foregroundColor(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
        .padding(18)
        .kloakCard()
    }

    private var createLocalCard: some View {
        VStack(spacing: 14) {
            SecureField("New Master Password (8+ chars)", text: $password)
                .padding(14)
                .background(Color.white.opacity(0.06))
                .clipShape(RoundedRectangle(cornerRadius: 12))

            SecureField("Confirm Master Password", text: $confirmPassword)
                .padding(14)
                .background(Color.white.opacity(0.06))
                .clipShape(RoundedRectangle(cornerRadius: 12))

            Button(action: createVault) {
                Text("Initialize Encrypted Vault")
                    .fontWeight(.semibold)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(KloakTheme.purpleAccent)
                    .foregroundColor(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .disabled(password.count < 8 || password != confirmPassword)

            Button("Back") { isCreatingLocal = false }
                .font(.footnote)
                .foregroundColor(.secondary)
        }
        .padding(18)
        .kloakCard()
    }

    private func performUnlock() {
        isWorking = true
        Task {
            _ = await vaultStore.unlock(masterPassword: password)
            isWorking = false
            password = ""
        }
    }

    private func createVault() {
        isWorking = true
        Task {
            try? await vaultStore.createLocalVault(masterPassword: password)
            isWorking = false
            password = ""
            confirmPassword = ""
        }
    }
}
