import SwiftUI
import AVFoundation

public struct LanSyncView: View {
    @EnvironmentObject var vaultStore: MobileVaultStore
    @EnvironmentObject var lanClient: LanSyncClient

    @State private var pairingUriInput: String = ""
    @State private var showScannerSheet: Bool = false
    @State private var feedbackMessage: String? = nil

    public var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    pairedMacCard
                    pairActionsCard
                    discoveredCard
                    systemAutoFillCard
                }
                .padding(16)
            }
            .background(KloakTheme.obsidianBg.ignoresSafeArea())
            .navigationTitle("LAN Sync & AutoFill")
            .sheet(isPresented: $showScannerSheet) {
                NavigationStack {
                    QRScannerSheet { code in
                        showScannerSheet = false
                        pairingUriInput = code
                        Task { await attemptPair(code) }
                    }
                    .navigationTitle("Scan Mac Pairing QR")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("Cancel") { showScannerSheet = false }
                        }
                    }
                }
            }
        }
    }

    private var pairedMacCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label("Mac Connection", systemImage: "desktopcomputer")
                    .font(.headline)
                Spacer()
                if lanClient.pairedMac != nil {
                    Text("Paired")
                        .font(.caption.bold())
                        .padding(.horizontal, 10)
                        .padding(.vertical, 4)
                        .background(KloakTheme.emeraldAccent.opacity(0.18))
                        .foregroundColor(KloakTheme.emeraldAccent)
                        .clipShape(Capsule())
                }
            }

            if let mac = lanClient.pairedMac {
                Text(mac.deviceName)
                    .font(.title3.bold())
                Text("Hosts: \(mac.hosts.joined(separator: ", ")):\(mac.port)")
                    .font(.caption.monospaced())
                    .foregroundColor(.secondary)

                if let status = vaultStore.metadata.lastSyncSummary {
                    Text(status)
                        .font(.caption)
                        .foregroundColor(KloakTheme.emeraldAccent)
                }

                HStack(spacing: 12) {
                    Button(action: { Task { await runSync() } }) {
                        HStack {
                            if lanClient.isSyncing { ProgressView().tint(.white) }
                            Label("Sync Now", systemImage: "arrow.triangle.2.circlepath")
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .background(KloakTheme.purpleAccent)
                        .foregroundColor(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                    .disabled(lanClient.isSyncing)

                    Button("Unpair", role: .destructive) {
                        lanClient.unpair()
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                    .background(KloakTheme.roseAccent.opacity(0.16))
                    .foregroundColor(KloakTheme.roseAccent)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                }
            } else {
                Text("Not paired yet. On Mac open Kloak -> Settings -> Sync & Accounts -> Pair Phone.")
                    .font(.subheadline)
                    .foregroundColor(.secondary)
            }

            if let msg = feedbackMessage ?? lanClient.errorMessage {
                Text(msg)
                    .font(.caption.weight(.medium))
                    .foregroundColor(lanClient.errorMessage != nil ? KloakTheme.roseAccent : KloakTheme.emeraldAccent)
            }
        }
        .padding(16)
        .kloakCard()
    }

    private var pairActionsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("PAIR WITH MAC")
                .font(.caption2.bold())
                .foregroundColor(.secondary)

            #if !targetEnvironment(simulator)
            Button(action: { showScannerSheet = true }) {
                Label("Scan Mac QR Code", systemImage: "qrcode.viewfinder")
                    .fontWeight(.semibold)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(KloakTheme.purpleAccent)
                    .foregroundColor(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
            }
            #endif

            TextField("Paste kloak-pair:// link from Mac", text: $pairingUriInput)
                .textFieldStyle(.plain)
                .font(.caption.monospaced())
                .padding(12)
                .background(Color.white.opacity(0.06))
                .clipShape(RoundedRectangle(cornerRadius: 10))
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()

            Button(action: { Task { await attemptPair(pairingUriInput) } }) {
                Text("Connect Using Pairing Link")
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color.white.opacity(0.1))
                    .clipShape(RoundedRectangle(cornerRadius: 10))
            }
            .disabled(pairingUriInput.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || lanClient.isSyncing)
        }
        .padding(16)
        .kloakCard()
    }

    private var discoveredCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("NEARBY KLOAK DESKTOPS (BONJOUR)")
                    .font(.caption2.bold())
                    .foregroundColor(.secondary)
                Spacer()
                ProgressView().scaleEffect(0.75)
            }
            if lanClient.discoveredMacs.isEmpty {
                Text("Listening for _kloak-sync._tcp on your local Wi-Fi…")
                    .font(.caption)
                    .foregroundColor(.secondary)
            } else {
                ForEach(lanClient.discoveredMacs) { mac in
                    HStack {
                        Image(systemName: "laptopcomputer")
                            .foregroundColor(KloakTheme.blueAccent)
                        Text(mac.name)
                            .font(.subheadline.weight(.medium))
                        Spacer()
                        Text("Detected")
                            .font(.caption2.bold())
                            .foregroundColor(KloakTheme.emeraldAccent)
                    }
                    .padding(.vertical, 4)
                }
            }
        }
        .padding(16)
        .kloakCard()
    }

    private var systemAutoFillCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("System-Wide iOS AutoFill", systemImage: "key.viewfinder")
                .font(.headline)
            Text("Enable Kloak in iOS Settings -> General -> AutoFill & Passwords (or Passwords -> Password Options) to fill credentials and copy 2FA codes across Safari and all apps offline.")
                .font(.caption)
                .foregroundColor(.secondary)
            Toggle("Unlock with Face ID / Touch ID", isOn: Binding(
                get: { vaultStore.metadata.biometricsEnabled },
                set: { vaultStore.setBiometricsEnabled($0) }
            ))
        }
        .padding(16)
        .kloakCard()
    }

    private func attemptPair(_ uri: String) async {
        do {
            try await lanClient.pairWithUriString(uri)
            feedbackMessage = "Paired and synced cleanly!"
            pairingUriInput = ""
        } catch {
            feedbackMessage = error.localizedDescription
        }
    }

    private func runSync() async {
        do {
            try await lanClient.syncNow()
            feedbackMessage = vaultStore.metadata.lastSyncSummary ?? "Vault synced."
        } catch {
            feedbackMessage = error.localizedDescription
        }
    }
}

private struct QRScannerSheet: UIViewControllerRepresentable {
    var onDetected: (String) -> Void

    func makeUIViewController(context: Context) -> ScannerVC {
        let vc = ScannerVC()
        vc.onDetected = onDetected
        return vc
    }

    func updateUIViewController(_ uiViewController: ScannerVC, context: Context) {}

    final class ScannerVC: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
        var onDetected: ((String) -> Void)?
        private let session = AVCaptureSession()
        private var didEmit = false

        override func viewDidLoad() {
            super.viewDidLoad()
            view.backgroundColor = .black
            guard let device = AVCaptureDevice.default(for: .video),
                  let input = try? AVCaptureDeviceInput(device: device),
                  session.canAddInput(input) else {
                return
            }
            session.addInput(input)
            let output = AVCaptureMetadataOutput()
            if session.canAddOutput(output) {
                session.addOutput(output)
                output.setMetadataObjectsDelegate(self, queue: .main)
                output.metadataObjectTypes = [.qr]
            }
            let preview = AVCaptureVideoPreviewLayer(session: session)
            preview.frame = view.bounds
            preview.videoGravity = .resizeAspectFill
            view.layer.addSublayer(preview)
            DispatchQueue.global(qos: .userInitiated).async {
                self.session.startRunning()
            }
        }

        func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput metadataObjects: [AVMetadataObject], from connection: AVCaptureConnection) {
            guard !didEmit,
                  let obj = metadataObjects.first as? AVMetadataMachineReadableCodeObject,
                  let str = obj.stringValue,
                  str.hasPrefix("kloak-pair://") else { return }
            didEmit = true
            session.stopRunning()
            onDetected?(str)
        }
    }
}
