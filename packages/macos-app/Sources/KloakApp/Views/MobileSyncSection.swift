import SwiftUI
import CoreImage.CIFilterBuiltins
import AppKit

public struct MobileSyncSection: View {
    @ObservedObject private var lanService = LanSyncService.shared
    @State private var pairingSession: PairingUriPayload? = nil
    @State private var secondsRemaining: Int = 0
    @State private var copiedPin: Bool = false
    @State private var copiedUri: Bool = false

    private let qrContext = CIContext()

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Label("Mobile LAN Sync (iOS & Android)", systemImage: "iphone.and.arrow.forward")
                    .font(.system(size: 14, weight: .bold))
                Spacer()
                HStack(spacing: 6) {
                    Circle()
                        .fill(lanService.isRunning ? LiquidGlassTheme.emeraldAccent : Color.secondary)
                        .frame(width: 8, height: 8)
                    Text(lanService.isRunning ? "Listening on Wi-Fi" : (lanService.isEnabled ? "Standby" : "Disabled"))
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(lanService.isRunning ? LiquidGlassTheme.emeraldAccent : .secondary)
                }
                .padding(.horizontal, 9)
                .padding(.vertical, 4)
                .background((lanService.isRunning ? LiquidGlassTheme.emeraldAccent : Color.secondary).opacity(0.12))
                .clipShape(Capsule())
            }

            VStack(alignment: .leading, spacing: 14) {
                Text("Sync credentials bidirectionally with Kloak on iOS and Android over your local Wi-Fi using X25519 + AES-256-GCM encryption. Mobile autofill continues working offline via on-device biometric storage.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)
                    .lineSpacing(2)

                Toggle("Enable Local Wi-Fi Sync Server", isOn: Binding(
                    get: { lanService.isEnabled },
                    set: { lanService.setLanSyncEnabled($0) }
                ))
                .toggleStyle(.switch)

                if lanService.isEnabled {
                    Divider().opacity(0.15)

                    HStack(spacing: 12) {
                        VStack(alignment: .leading, spacing: 3) {
                            Text("LOCAL NETWORK ENDPOINT")
                                .font(.system(size: 10, weight: .bold))
                                .foregroundColor(.secondary)
                            let hostsText = lanService.lanHosts.isEmpty ? "127.0.0.1" : lanService.lanHosts.joined(separator: ", ")
                            Text("\(hostsText):\(lanService.boundPort)")
                                .font(.system(size: 12, design: .monospaced))
                                .foregroundColor(.primary)
                                .textSelection(.enabled)
                        }

                        Spacer()

                        Button(action: {
                            pairingSession = lanService.startPairingSession()
                            secondsRemaining = Int(LanSyncConstants.pairingTtlSeconds)
                        }) {
                            HStack(spacing: 6) {
                                Image(systemName: pairingSession == nil ? "qrcode" : "arrow.clockwise")
                                Text(pairingSession == nil ? "Pair Phone" : "Regenerate QR")
                            }
                        }
                        .buttonStyle(GlassCapsuleButton(isPrimary: true))
                    }

                    if let session = pairingSession, secondsRemaining > 0 {
                        pairingCard(session: session)
                    }

                    Divider().opacity(0.15)

                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text("PAIRED MOBILE DEVICES (\(lanService.activePairedDevices().count))")
                                .font(.system(size: 10, weight: .bold))
                                .foregroundColor(.secondary)
                            Spacer()
                            Button("Refresh") {
                                Task { await lanService.refreshFromHelperIfClient() }
                            }
                            .font(.system(size: 11, weight: .medium))
                            .buttonStyle(.plain)
                            .foregroundColor(LiquidGlassTheme.primaryAccent)
                        }

                        let devices = lanService.activePairedDevices()
                        if devices.isEmpty {
                            Text("No phones paired yet. Click \"Pair Phone\" and scan the QR code from Kloak on iOS or Android.")
                                .font(.system(size: 11))
                                .foregroundColor(.secondary)
                                .padding(.vertical, 6)
                        } else {
                            ForEach(devices) { device in
                                HStack(spacing: 10) {
                                    Image(systemName: device.platform == .ios ? "iphone" : "candybarphone")
                                        .font(.system(size: 16))
                                        .foregroundColor(LiquidGlassTheme.primaryAccent)
                                        .frame(width: 28, height: 28)
                                        .background(LiquidGlassTheme.primaryAccent.opacity(0.12))
                                        .clipShape(RoundedRectangle(cornerRadius: 7))

                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(device.deviceName)
                                            .font(.system(size: 12, weight: .semibold))
                                        HStack(spacing: 8) {
                                            Text(device.platform.rawValue.uppercased())
                                                .font(.system(size: 9, weight: .bold))
                                                .foregroundColor(.secondary)
                                            if let syncAt = device.lastSyncAt,
                                               let parsed = VaultSyncMerge.parseISODate(syncAt) {
                                                Text("Last sync \(parsed.formatted(date: .abbreviated, time: .shortened))")
                                                    .font(.system(size: 10))
                                                    .foregroundColor(.secondary)
                                            }
                                        }
                                    }

                                    Spacer()

                                    Button("Revoke") {
                                        _ = lanService.revokeDevice(id: device.deviceId)
                                    }
                                    .font(.system(size: 11, weight: .semibold))
                                    .foregroundColor(LiquidGlassTheme.roseAccent)
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 5)
                                    .background(LiquidGlassTheme.roseAccent.opacity(0.12))
                                    .clipShape(Capsule())
                                    .buttonStyle(.plain)
                                }
                                .padding(10)
                                .background(Color.white.opacity(0.03))
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                        }
                    }
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.black.opacity(0.2))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .padding(14)
        .glassEffect(cornerRadius: 16)
        .task {
            await lanService.refreshFromHelperIfClient()
        }
        .onReceive(Timer.publish(every: 1.0, on: .main, in: .common).autoconnect()) { _ in
            if secondsRemaining > 0 {
                secondsRemaining -= 1
                if secondsRemaining == 0 {
                    pairingSession = nil
                }
            }
        }
    }

    @ViewBuilder
    private func pairingCard(session: PairingUriPayload) -> some View {
        HStack(alignment: .top, spacing: 16) {
            if let qrImage = generateQRCode(from: session.uri) {
                Image(nsImage: qrImage)
                    .interpolation(.none)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 148, height: 148)
                    .padding(10)
                    .background(Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("Scan QR in Kloak Mobile")
                        .font(.system(size: 13, weight: .bold))
                    Spacer()
                    Text("Expires in \(secondsRemaining)s")
                        .font(.system(size: 11, weight: .semibold, design: .monospaced))
                        .foregroundColor(secondsRemaining < 30 ? LiquidGlassTheme.amberAccent : .secondary)
                }

                Text("Open Kloak on your iPhone or Android phone -> Sync -> Scan Pairing QR, or enter the pairing code manually.")
                    .font(.system(size: 11))
                    .foregroundColor(.secondary)

                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("6-DIGIT PAIRING CODE")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundColor(.secondary)
                        Text(session.code)
                            .font(.system(size: 20, weight: .bold, design: .monospaced))
                            .foregroundColor(LiquidGlassTheme.primaryAccent)
                            .textSelection(.enabled)
                    }

                    Spacer()

                    Button(action: {
                        NSPasteboard.general.clearContents()
                        NSPasteboard.general.setString(session.code, forType: .string)
                        copiedPin = true
                        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { copiedPin = false }
                    }) {
                        Text(copiedPin ? "Copied PIN" : "Copy PIN")
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: false))

                    Button(action: {
                        NSPasteboard.general.clearContents()
                        NSPasteboard.general.setString(session.uri, forType: .string)
                        copiedUri = true
                        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { copiedUri = false }
                    }) {
                        Text(copiedUri ? "Copied Link" : "Copy Link")
                    }
                    .buttonStyle(GlassCapsuleButton(isPrimary: false))
                }
            }
        }
        .padding(14)
        .background(Color.white.opacity(0.04))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(LiquidGlassTheme.primaryAccent.opacity(0.35), lineWidth: 1)
        )
    }

    private func generateQRCode(from string: String) -> NSImage? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(string.utf8)
        filter.correctionLevel = "M"
        guard let outputImage = filter.outputImage else { return nil }
        let scaled = outputImage.transformed(by: CGAffineTransform(scaleX: 10, y: 10))
        guard let cgImage = qrContext.createCGImage(scaled, from: scaled.extent) else { return nil }
        return NSImage(cgImage: cgImage, size: NSSize(width: 240, height: 240))
    }
}
