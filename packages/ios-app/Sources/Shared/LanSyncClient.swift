import Foundation
import Network
import CryptoKit
import UIKit

public struct DiscoveredMacEndpoint: Identifiable, Hashable, Sendable {
    public var id: String
    public var name: String
    public var endpoint: NWEndpoint
    public var resolvedHost: String?
    public var resolvedPort: Int?
}

public enum LanSyncClientError: Error, LocalizedError {
    case notPaired
    case invalidPairingUri
    case noReachableHost
    case serverError(String)

    public var errorDescription: String? {
        switch self {
        case .notPaired: return "Not paired with any Mac yet."
        case .invalidPairingUri: return "Invalid QR / pairing URI."
        case .noReachableHost: return "Could not reach Kloak on your local Wi-Fi network. Ensure Kloak is running on Mac on the same Wi-Fi."
        case .serverError(let msg): return msg
        }
    }
}

@MainActor
public final class LanSyncClient: ObservableObject {
    public static let shared = LanSyncClient()

    @Published public var pairedMac: PairedMacRecord?
    @Published public var discoveredMacs: [DiscoveredMacEndpoint] = []
    @Published public var isSyncing: Bool = false
    @Published public var statusMessage: String? = nil
    @Published public var errorMessage: String? = nil

    private var browser: NWBrowser?
    private let storage = SharedVaultStorage.shared
    private let identity: LanIdentity

    private init() {
        let deviceName = UIDevice.current.name.isEmpty ? "iPhone" : UIDevice.current.name
        self.identity = storage.loadOrCreateLanIdentity(deviceName: deviceName, platform: .ios)
        self.pairedMac = storage.loadPairedMac()
    }

    public func startDiscovery() {
        guard browser == nil else { return }
        let params = NWParameters.tcp
        params.includePeerToPeer = true
        let newBrowser = NWBrowser(for: .bonjour(type: LanSyncConstants.serviceType, domain: "local."), using: params)

        newBrowser.browseResultsChangedHandler = { [weak self] results, _ in
            Task { @MainActor [weak self] in
                guard let self = self else { return }
                var list: [DiscoveredMacEndpoint] = []
                for res in results {
                    if case let .service(name, _, _, _) = res.endpoint {
                        list.append(DiscoveredMacEndpoint(
                            id: "\(res.endpoint.debugDescription)",
                            name: name,
                            endpoint: res.endpoint
                        ))
                    }
                }
                self.discoveredMacs = list
            }
        }
        newBrowser.start(queue: .main)
        self.browser = newBrowser
    }

    public func stopDiscovery() {
        browser?.cancel()
        browser = nil
    }

    public func unpair() {
        storage.savePairedMac(nil)
        pairedMac = nil
        statusMessage = "Unpaired from Mac."
    }

    // MARK: - Pairing

    public func pairWithUriString(_ rawUri: String) async throws {
        guard let comps = URLComponents(string: rawUri.trimmingCharacters(in: .whitespacesAndNewlines)),
              comps.scheme == "kloak-pair",
              let items = comps.queryItems else {
            throw LanSyncClientError.invalidPairingUri
        }
        let dict = Dictionary(uniqueKeysWithValues: items.compactMap { qi in qi.value.map { (qi.name, $0) } })
        guard let hostsCsv = dict["hosts"],
              let portStr = dict["port"], let port = Int(portStr),
              let macDeviceId = dict["deviceId"],
              let macPubKey = dict["pk"],
              let code = dict["code"],
              !macDeviceId.isEmpty, !macPubKey.isEmpty, !code.isEmpty else {
            throw LanSyncClientError.invalidPairingUri
        }
        let macName = dict["name"] ?? "Kloak Mac"
        let hosts = hostsCsv.split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        try await pair(hosts: hosts, port: port, macDeviceId: macDeviceId, macName: macName, macPublicKeyBase64: macPubKey, pairingCode: code)
    }

    public func pairManual(host: String, port: Int, pairingCode: String) async throws {
        let trimmedHost = host.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedHost.isEmpty, !pairingCode.isEmpty else {
            throw LanSyncClientError.invalidPairingUri
        }
        // Discover Mac deviceId/pk via QR or prompt for URI if manual without pk
        throw LanSyncClientError.serverError("Paste or scan the Pairing Link/QR shown in Kloak Desktop -> Settings -> Sync.")
    }

    public func pair(
        hosts: [String],
        port: Int,
        macDeviceId: String,
        macName: String,
        macPublicKeyBase64: String,
        pairingCode: String
    ) async throws {
        isSyncing = true
        errorMessage = nil
        defer { isSyncing = false }

        let sharedSecret = try LanCryptoCodec.computeSharedSecretData(
            myPrivateKeyBase64: identity.privateKeyBase64,
            peerPublicKeyBase64: macPublicKeyBase64
        )
        let pairingKey = LanCryptoCodec.derivePairingKey(
            sharedSecretData: sharedSecret,
            pairingCode: pairingCode.trimmingCharacters(in: .whitespacesAndNewlines),
            macDeviceId: macDeviceId,
            clientDeviceId: identity.deviceId
        )

        var randomNonce = Data(count: 12)
        _ = randomNonce.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, 12, $0.baseAddress!) }
        let nonceB64 = randomNonce.base64EncodedString()
        let ts = Int64(Date().timeIntervalSince1970 * 1000)
        let proof = LanCryptoCodec.computePairingProofHmac(
            pairingKey: pairingKey,
            macDeviceId: macDeviceId,
            clientDeviceId: identity.deviceId,
            nonceBase64: nonceB64,
            timestampMs: ts
        )

        let reqObj = LanPairRequest(
            deviceId: identity.deviceId,
            deviceName: identity.deviceName,
            platform: .ios,
            publicKeyBase64: identity.publicKeyBase64,
            proofHmacBase64: proof,
            nonceBase64: nonceB64,
            timestampMs: ts
        )
        let reqData = try JSONEncoder().encode(reqObj)

        let (respData, usedHost) = try await postToReachableHost(hosts: hosts, port: port, path: "/lan/v1/pair", body: reqData)
        let resp = try JSONDecoder().decode(LanPairResponse.self, from: respData)
        let ack = try LanCryptoCodec.openEnvelope(key: pairingKey, envelope: resp.envelope, as: LanPairAckPayload.self)

        let orderedHosts = [usedHost] + hosts.filter { $0 != usedHost }
        let record = PairedMacRecord(
            deviceId: ack.macDeviceId,
            deviceName: ack.macName.isEmpty ? macName : ack.macName,
            publicKeyBase64: ack.macPublicKeyBase64,
            hosts: orderedHosts,
            port: port,
            pairedAt: ack.pairedAt,
            lastSyncAt: ack.pairedAt
        )
        storage.savePairedMac(record)
        self.pairedMac = record
        self.statusMessage = "Paired with \(record.deviceName)!"

        // Immediately perform first pull/merge sync!
        try await syncNow()
    }

    // MARK: - Bidirectional Sync

    public func syncNow() async throws {
        guard var mac = pairedMac else {
            throw LanSyncClientError.notPaired
        }
        isSyncing = true
        errorMessage = nil
        defer { isSyncing = false }

        let store = MobileVaultStore.shared
        let sharedSecret = try LanCryptoCodec.computeSharedSecretData(
            myPrivateKeyBase64: identity.privateKeyBase64,
            peerPublicKeyBase64: mac.publicKeyBase64
        )
        let sessionKey = LanCryptoCodec.deriveSessionKey(
            sharedSecretData: sharedSecret,
            macDeviceId: mac.deviceId,
            clientDeviceId: identity.deviceId
        )

        let innerReq = LanSyncInnerRequest(
            requestId: UUID().uuidString.lowercased(),
            timestampMs: Int64(Date().timeIntervalSince1970 * 1000),
            action: "sync",
            clientUpdatedAt: store.metadata.lastSyncAt,
            clientItems: store.isUnlocked ? store.items : nil,
            clientFolders: store.isUnlocked ? store.folders : nil,
            clientTombstones: storage.loadTombstones(),
            clientUnlocked: store.isUnlocked
        )

        let sealedReq = try LanCryptoCodec.sealEnvelope(
            key: sessionKey,
            senderDeviceId: identity.deviceId,
            payload: innerReq
        )
        let reqData = try JSONEncoder().encode(sealedReq)

        let candidateHosts = mac.hosts + discoveredMacs.compactMap(\.resolvedHost)
        let (respData, usedHost) = try await postToReachableHost(
            hosts: Array(NSOrderedSet(array: candidateHosts)) as? [String] ?? mac.hosts,
            port: mac.port,
            path: "/lan/v1/sync",
            body: reqData
        )
        let respEnvelope = try JSONDecoder().decode(LanEncryptedEnvelope.self, from: respData)
        let innerResp = try LanCryptoCodec.openEnvelope(key: sessionKey, envelope: respEnvelope, as: LanSyncInnerResponse.self)

        store.applyServerSyncResponse(innerResp)

        if !mac.hosts.contains(usedHost) {
            mac.hosts.insert(usedHost, at: 0)
        }
        mac.lastSyncAt = VaultSyncMerge.formatISODate()
        storage.savePairedMac(mac)
        self.pairedMac = mac
        self.statusMessage = store.metadata.lastSyncSummary ?? "Synced"
    }

    private func postToReachableHost(hosts: [String], port: Int, path: String, body: Data) async throws -> (Data, String) {
        var lastErr: Error = LanSyncClientError.noReachableHost
        for host in hosts where !host.isEmpty {
            guard let url = URL(string: "http://\(host):\(port)\(path)") else { continue }
            var req = URLRequest(url: url)
            req.httpMethod = "POST"
            req.timeoutInterval = 6.0
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = body

            do {
                let (data, response) = try await URLSession.shared.data(for: req)
                guard let http = response as? HTTPURLResponse else { continue }
                if (200..<300).contains(http.statusCode) {
                    return (data, host)
                }
                if let errJson = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                   let msg = errJson["error"] as? String {
                    lastErr = LanSyncClientError.serverError(msg)
                } else {
                    lastErr = LanSyncClientError.serverError("HTTP \(http.statusCode)")
                }
            } catch {
                lastErr = error
            }
        }
        throw lastErr
    }
}
