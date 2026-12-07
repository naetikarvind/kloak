import Foundation
import Network
import CryptoKit
import Darwin

@MainActor
public final class LanSyncService: ObservableObject {
    public static let shared = LanSyncService()

    @Published public var isEnabled: Bool {
        didSet {
            UserDefaults.standard.set(isEnabled, forKey: "kloak.lanSyncEnabled")
            if !VaultStore.shared.isClientMode {
                if isEnabled {
                    startServer()
                } else {
                    stopServer()
                }
            }
        }
    }

    @Published public var isRunning: Bool = false
    @Published public var boundPort: UInt16 = LanSyncConstants.defaultPort
    @Published public var lanHosts: [String] = []
    @Published public var pairedDevices: [PairedDeviceRecord] = []
    @Published public var activePairing: PairingUriPayload? = nil
    @Published public var lastError: String? = nil
    @Published public var lastSyncActivity: Date? = nil

    private var listener: NWListener?
    private var identity: LanIdentity
    private var tombstones: [DeletedTombstone] = []
    private var activePairingExpiresAt: Date? = nil
    private let replayGuard = LanReplayGuard()
    private let stateDir: URL
    private let identityURL: URL
    private let devicesURL: URL
    private let tombstonesURL: URL

    private init() {
        let stored = UserDefaults.standard.object(forKey: "kloak.lanSyncEnabled") as? Bool
        self.isEnabled = stored ?? true

        let dir = VaultStore.vaultDirectoryURL
        self.stateDir = dir
        self.identityURL = dir.appendingPathComponent("lan-identity.json")
        self.devicesURL = dir.appendingPathComponent("paired-devices.json")
        self.tombstonesURL = dir.appendingPathComponent("sync-tombstones.json")

        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)

        if let data = try? Data(contentsOf: identityURL),
           let loaded = try? JSONDecoder().decode(LanIdentity.self, from: data),
           !loaded.deviceId.isEmpty {
            self.identity = loaded
        } else {
            let macName = Host.current().localizedName ?? ProcessInfo.processInfo.hostName.replacingOccurrences(of: ".local", with: "")
            let created = LanCryptoCodec.generateIdentity(deviceName: macName.isEmpty ? "Kloak Mac" : macName, platform: .desktop)
            self.identity = created
            Self.writePrivateJson(created, to: identityURL)
        }

        if let data = try? Data(contentsOf: devicesURL),
           let loaded = try? JSONDecoder().decode([PairedDeviceRecord].self, from: data) {
            self.pairedDevices = loaded
        }
        if let data = try? Data(contentsOf: tombstonesURL),
           let loaded = try? JSONDecoder().decode([DeletedTombstone].self, from: data) {
            self.tombstones = VaultSyncMerge.normalizeTombstones(loaded)
        }

        self.lanHosts = Self.currentLanIPv4Addresses()
    }

    // MARK: - Server Lifecycle (Core Helper / Standalone)

    public func startServer(port: UInt16 = LanSyncConstants.defaultPort) {
        guard !VaultStore.shared.isClientMode else { return }
        guard isEnabled, listener == nil else { return }

        do {
            let params = NWParameters.tcp
            params.allowLocalEndpointReuse = true
            let nwPort = NWEndpoint.Port(rawValue: port) ?? NWEndpoint.Port(integerLiteral: LanSyncConstants.defaultPort)
            let newListener = try NWListener(using: params, on: nwPort)

            var txtDict = [String: String]()
            txtDict["v"] = "1"
            txtDict["id"] = identity.deviceId
            txtDict["name"] = identity.deviceName
            newListener.service = NWListener.Service(
                name: identity.deviceName,
                type: LanSyncConstants.serviceType,
                txtRecord: NWTXTRecord(txtDict)
            )

            newListener.stateUpdateHandler = { [weak self] state in
                Task { @MainActor [weak self] in
                    guard let self = self else { return }
                    switch state {
                    case .ready:
                        self.isRunning = true
                        if let actualPort = newListener.port?.rawValue {
                            self.boundPort = actualPort
                        }
                        self.lanHosts = Self.currentLanIPv4Addresses()
                        self.lastError = nil
                        print("[Kloak LAN] E2EE Sync Server listening on 0.0.0.0:\(self.boundPort) (\(LanSyncConstants.serviceType))")
                    case .failed(let err):
                        self.isRunning = false
                        self.lastError = err.localizedDescription
                        print("[Kloak LAN] Listener failed: \(err)")
                        self.listener?.cancel()
                        self.listener = nil
                        if err == NWError.posix(.EADDRINUSE) && port != 0 {
                            self.startServer(port: 0)
                        }
                    case .cancelled:
                        self.isRunning = false
                    default:
                        break
                    }
                }
            }

            newListener.newConnectionHandler = { [weak self] conn in
                Task { @MainActor [weak self] in
                    self?.handleConnection(conn)
                }
            }

            self.listener = newListener
            newListener.start(queue: .global(qos: .userInitiated))
        } catch {
            self.lastError = error.localizedDescription
            self.isRunning = false
        }
    }

    public func stopServer() {
        listener?.cancel()
        listener = nil
        isRunning = false
    }

    // MARK: - Pairing & Device Management

    @discardableResult
    public func startPairingSession() -> PairingUriPayload {
        if VaultStore.shared.isClientMode {
            if case .success(let val) = HelperClient.shared.callSync(method: "lan.startPairing", timeoutSeconds: 5.0),
               let payload = val.decodeValue(PairingUriPayload.self) {
                self.activePairing = payload
                self.activePairingExpiresAt = VaultSyncMerge.parseISODate(payload.expiresAt)
                return payload
            }
        }

        self.lanHosts = Self.currentLanIPv4Addresses()
        let code = LanCryptoCodec.generatePairingCode()
        let expires = Date().addingTimeInterval(LanSyncConstants.pairingTtlSeconds)
        let hosts = lanHosts.isEmpty ? ["127.0.0.1"] : lanHosts
        let uri = LanCryptoCodec.buildPairingUri(
            hosts: hosts,
            port: Int(boundPort),
            deviceId: identity.deviceId,
            publicKeyBase64: identity.publicKeyBase64,
            code: code,
            deviceName: identity.deviceName
        )
        let payload = PairingUriPayload(
            hosts: hosts,
            port: Int(boundPort),
            deviceId: identity.deviceId,
            publicKeyBase64: identity.publicKeyBase64,
            code: code,
            deviceName: identity.deviceName,
            uri: uri,
            expiresAt: VaultSyncMerge.formatISODate(expires)
        )
        self.activePairing = payload
        self.activePairingExpiresAt = expires
        return payload
    }

    public func refreshFromHelperIfClient() async {
        if VaultStore.shared.isClientMode {
            let statusRes = await HelperClient.shared.callAsync(method: "lan.status", timeoutSeconds: 4.0)
            if case .success(let val) = statusRes, let info = val.decodeValue(LanSyncStatusInfo.self) {
                self.isRunning = info.running
                if UserDefaults.standard.object(forKey: "kloak.lanSyncEnabled") == nil || self.isEnabled != info.enabled {
                    UserDefaults.standard.set(info.enabled, forKey: "kloak.lanSyncEnabled")
                }
                self.boundPort = UInt16(clamping: info.port)
                self.lanHosts = info.hosts
            }
            let devRes = await HelperClient.shared.callAsync(method: "lan.listDevices", timeoutSeconds: 4.0)
            if case .success(let val) = devRes, let devs = val.decodeValue([PairedDeviceRecord].self) {
                self.pairedDevices = devs
            }
        } else {
            self.lanHosts = Self.currentLanIPv4Addresses()
        }
    }

    public func activePairedDevices() -> [PairedDeviceRecord] {
        pairedDevices.filter { !$0.revoked }
    }

    @discardableResult
    public func revokeDevice(id: String) -> Bool {
        if VaultStore.shared.isClientMode {
            if case .success(let val) = HelperClient.shared.callSync(method: "lan.revokeDevice", params: ["deviceId": .string(id)], timeoutSeconds: 5.0) {
                self.pairedDevices.removeAll { $0.deviceId == id }
                return val.dictionaryValue?["revoked"]?.boolValue ?? true
            }
            return false
        }
        guard let idx = pairedDevices.firstIndex(where: { $0.deviceId == id }) else { return false }
        pairedDevices[idx].revoked = true
        Self.writePrivateJson(pairedDevices, to: devicesURL)
        return true
    }

    public func setLanSyncEnabled(_ enabled: Bool) {
        self.isEnabled = enabled
        if VaultStore.shared.isClientMode {
            _ = HelperClient.shared.callSync(method: "lan.setEnabled", params: ["enabled": .bool(enabled)], timeoutSeconds: 4.0)
        }
    }

    public func recordTombstones(_ newEntries: [DeletedTombstone]) {
        guard !newEntries.isEmpty else { return }
        tombstones = VaultSyncMerge.normalizeTombstones(tombstones + newEntries)
        Self.writePrivateJson(tombstones, to: tombstonesURL)
    }

    public func statusInfo() -> LanSyncStatusInfo {
        let pairingValid = activePairing != nil && (activePairingExpiresAt ?? .distantPast) > Date()
        return LanSyncStatusInfo(
            running: isRunning,
            enabled: isEnabled,
            port: Int(boundPort),
            hosts: Self.currentLanIPv4Addresses(),
            deviceId: identity.deviceId,
            deviceName: identity.deviceName,
            pairedCount: activePairedDevices().count,
            pairingActive: pairingValid,
            pairingExpiresAt: pairingValid ? activePairing?.expiresAt : nil
        )
    }

    // MARK: - HTTP Connection Handling

    private func handleConnection(_ connection: NWConnection) {
        connection.start(queue: .global(qos: .userInitiated))
        receiveHttpChunk(connection: connection, buffer: Data())
    }

    private func receiveHttpChunk(connection: NWConnection, buffer: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 262_144) { [weak self] data, _, isComplete, error in
            guard let self = self else { return }
            var nextBuf = buffer
            if let data = data {
                nextBuf.append(data)
            }

            if let parsed = Self.tryParseHttpRequest(from: nextBuf) {
                Task { @MainActor [weak self] in
                    guard let self = self else {
                        connection.cancel()
                        return
                    }
                    let (status, responseObj) = await self.dispatchHttp(method: parsed.method, path: parsed.path, body: parsed.body)
                    Self.sendHttpResponse(connection: connection, statusCode: status, body: responseObj)
                }
                return
            }

            if error != nil || isComplete || nextBuf.count > 16 * 1024 * 1024 {
                connection.cancel()
                return
            }

            Task { @MainActor [weak self] in
                self?.receiveHttpChunk(connection: connection, buffer: nextBuf)
            }
        }
    }

    nonisolated private static func tryParseHttpRequest(from buffer: Data) -> (method: String, path: String, body: Data)? {
        guard let separatorRange = buffer.range(of: Data("\r\n\r\n".utf8)) else {
            return nil
        }
        let headerData = buffer.subdata(in: 0..<separatorRange.lowerBound)
        guard let headerStr = String(data: headerData, encoding: .utf8) else { return nil }
        let lines = headerStr.components(separatedBy: "\r\n")
        guard let requestLine = lines.first else { return nil }
        let parts = requestLine.split(separator: " ")
        guard parts.count >= 2 else { return nil }
        let method = String(parts[0]).uppercased()
        let path = String(parts[1]).split(separator: "?").first.map(String.init) ?? "/"

        var contentLength = 0
        for line in lines.dropFirst() {
            let lower = line.lowercased()
            if lower.hasPrefix("content-length:") {
                let rawLen = lower.dropFirst("content-length:".count).trimmingCharacters(in: .whitespaces)
                contentLength = Int(rawLen) ?? 0
            }
        }

        let bodyStart = separatorRange.upperBound
        let availableBody = buffer.count - bodyStart
        guard availableBody >= contentLength else { return nil }
        let body = contentLength > 0 ? buffer.subdata(in: bodyStart..<(bodyStart + contentLength)) : Data()
        return (method, path, body)
    }

    private func dispatchHttp(method: String, path: String, body: Data) async -> (Int, Data) {
        do {
            if method == "GET" && path == "/lan/v1/health" {
                let info: [String: Any] = [
                    "service": "kloak-lan-sync",
                    "version": LanSyncConstants.protocolVersion,
                    "deviceId": identity.deviceId,
                    "deviceName": identity.deviceName,
                    "isUnlocked": VaultStore.shared.isUnlocked,
                    "isInitialized": VaultStore.shared.hasVault
                ]
                return (200, try JSONSerialization.data(withJSONObject: info))
            }

            guard method == "POST" else {
                return (405, Data(#"{"error":"Method not allowed"}"#.utf8))
            }

            if path == "/lan/v1/pair" {
                let req = try JSONDecoder().decode(LanPairRequest.self, from: body)
                let resp = try processPairRequest(req)
                return (200, try JSONEncoder().encode(resp))
            }

            if path == "/lan/v1/sync" {
                let env = try JSONDecoder().decode(LanEncryptedEnvelope.self, from: body)
                let respEnv = try await processSyncEnvelope(env)
                return (200, try JSONEncoder().encode(respEnv))
            }

            return (404, Data(#"{"error":"Not found"}"#.utf8))
        } catch {
            let errObj = ["error": error.localizedDescription]
            let errData = (try? JSONSerialization.data(withJSONObject: errObj)) ?? Data(#"{"error":"Internal error"}"#.utf8)
            return (400, errData)
        }
    }

    private func processPairRequest(_ req: LanPairRequest) throws -> LanPairResponse {
        guard let session = activePairing,
              let expiresAt = activePairingExpiresAt,
              Date() <= expiresAt else {
            throw LanProtocolError.pairingExpired
        }

        try replayGuard.checkAndRecord(requestId: "pair:\(req.deviceId)", nonceBase64: req.nonceBase64, timestampMs: req.timestampMs)

        let sharedSecret = try LanCryptoCodec.computeSharedSecretData(
            myPrivateKeyBase64: identity.privateKeyBase64,
            peerPublicKeyBase64: req.publicKeyBase64
        )
        let pairingKey = LanCryptoCodec.derivePairingKey(
            sharedSecretData: sharedSecret,
            pairingCode: session.code,
            macDeviceId: identity.deviceId,
            clientDeviceId: req.deviceId
        )

        guard LanCryptoCodec.verifyPairingProofHmac(
            pairingKey: pairingKey,
            macDeviceId: identity.deviceId,
            clientDeviceId: req.deviceId,
            nonceBase64: req.nonceBase64,
            timestampMs: req.timestampMs,
            providedBase64: req.proofHmacBase64
        ) else {
            throw LanProtocolError.invalidProof
        }

        let nowIso = VaultSyncMerge.formatISODate()
        let record = PairedDeviceRecord(
            deviceId: req.deviceId,
            deviceName: req.deviceName.isEmpty ? "Mobile Device" : req.deviceName,
            platform: req.platform,
            publicKeyBase64: req.publicKeyBase64,
            pairedAt: nowIso,
            lastSyncAt: nowIso,
            revoked: false
        )

        if let idx = pairedDevices.firstIndex(where: { $0.deviceId == req.deviceId }) {
            pairedDevices[idx] = record
        } else {
            pairedDevices.append(record)
        }
        Self.writePrivateJson(pairedDevices, to: devicesURL)

        // One-time PIN consumption
        self.activePairing = nil
        self.activePairingExpiresAt = nil
        self.lastSyncActivity = Date()

        let ack = LanPairAckPayload(
            macDeviceId: identity.deviceId,
            macName: identity.deviceName,
            macPublicKeyBase64: identity.publicKeyBase64,
            pairedAt: nowIso
        )
        let env = try LanCryptoCodec.sealEnvelope(key: pairingKey, senderDeviceId: identity.deviceId, payload: ack)
        return LanPairResponse(status: "paired", envelope: env)
    }

    private func processSyncEnvelope(_ envelope: LanEncryptedEnvelope) async throws -> LanEncryptedEnvelope {
        guard let peerIdx = pairedDevices.firstIndex(where: { $0.deviceId == envelope.senderDeviceId && !$0.revoked }) else {
            throw LanProtocolError.untrustedDevice
        }
        let peer = pairedDevices[peerIdx]

        let sharedSecret = try LanCryptoCodec.computeSharedSecretData(
            myPrivateKeyBase64: identity.privateKeyBase64,
            peerPublicKeyBase64: peer.publicKeyBase64
        )
        let sessionKey = LanCryptoCodec.deriveSessionKey(
            sharedSecretData: sharedSecret,
            macDeviceId: identity.deviceId,
            clientDeviceId: peer.deviceId
        )

        let inner = try LanCryptoCodec.openEnvelope(key: sessionKey, envelope: envelope, as: LanSyncInnerRequest.self)
        try replayGuard.checkAndRecord(requestId: inner.requestId, nonceBase64: envelope.nonceBase64, timestampMs: inner.timestampMs)

        let nowIso = VaultSyncMerge.formatISODate()
        pairedDevices[peerIdx].lastSyncAt = nowIso
        Self.writePrivateJson(pairedDevices, to: devicesURL)
        self.lastSyncActivity = Date()

        let store = VaultStore.shared
        let nowMs = Int64(Date().timeIntervalSince1970 * 1000)

        let responsePayload: LanSyncInnerResponse
        if inner.action == "ping" {
            responsePayload = LanSyncInnerResponse(
                requestId: inner.requestId,
                timestampMs: nowMs,
                macUnlocked: store.isUnlocked,
                macDeviceId: identity.deviceId,
                macName: identity.deviceName,
                vaultFile: nil,
                items: nil,
                folders: nil,
                tombstones: nil,
                vaultUpdatedAt: nil,
                stats: nil,
                pendingMacUnlock: nil
            )
        } else if store.isUnlocked {
            if let clientTombstones = inner.clientTombstones, !clientTombstones.isEmpty {
                recordTombstones(clientTombstones)
            }

            let stats = await store.applyLanMerge(
                remoteItems: inner.clientItems ?? [],
                remoteFolders: inner.clientFolders ?? [],
                tombstones: self.tombstones
            )

            let diskFile = Self.loadVaultFileFromDisk()
            responsePayload = LanSyncInnerResponse(
                requestId: inner.requestId,
                timestampMs: nowMs,
                macUnlocked: true,
                macDeviceId: identity.deviceId,
                macName: identity.deviceName,
                vaultFile: diskFile,
                items: store.items,
                folders: store.folders,
                tombstones: self.tombstones,
                vaultUpdatedAt: nowIso,
                stats: stats,
                pendingMacUnlock: false
            )
        } else {
            let hasClientMutations = !(inner.clientItems ?? []).isEmpty || !(inner.clientTombstones ?? []).isEmpty
            responsePayload = LanSyncInnerResponse(
                requestId: inner.requestId,
                timestampMs: nowMs,
                macUnlocked: false,
                macDeviceId: identity.deviceId,
                macName: identity.deviceName,
                vaultFile: Self.loadVaultFileFromDisk(),
                items: nil,
                folders: nil,
                tombstones: self.tombstones,
                vaultUpdatedAt: nil,
                stats: nil,
                pendingMacUnlock: hasClientMutations
            )
        }

        return try LanCryptoCodec.sealEnvelope(key: sessionKey, senderDeviceId: identity.deviceId, payload: responsePayload)
    }

    // MARK: - Helpers

    private static func loadVaultFileFromDisk() -> VaultFile? {
        let url = VaultStore.vaultFileURL.resolvingSymlinksInPath()
        guard let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(VaultFile.self, from: data)
    }

    nonisolated private static func sendHttpResponse(connection: NWConnection, statusCode: Int, body: Data) {
        let reason = statusCode == 200 ? "OK" : (statusCode == 404 ? "Not Found" : "Error")
        let header = "HTTP/1.1 \(statusCode) \(reason)\r\nContent-Type: application/json\r\nContent-Length: \(body.count)\r\nConnection: close\r\n\r\n"
        var packet = Data(header.utf8)
        packet.append(body)
        connection.send(content: packet, completion: .contentProcessed { _ in
            connection.cancel()
        })
    }

    private static func writePrivateJson<T: Encodable>(_ value: T, to url: URL) {
        guard let data = try? JSONEncoder().encode(value) else { return }
        try? data.write(to: url, options: .atomic)
        try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path)
    }

    public static func currentLanIPv4Addresses() -> [String] {
        var addresses: [String] = []
        var ifaddr: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&ifaddr) == 0, let firstAddr = ifaddr else { return [] }
        defer { freeifaddrs(ifaddr) }

        for ptr in sequence(first: firstAddr, next: { $0.pointee.ifa_next }) {
            let interface = ptr.pointee
            let addrFamily = interface.ifa_addr.pointee.sa_family
            if addrFamily == UInt8(AF_INET) {
                let flags = Int32(interface.ifa_flags)
                let isUp = (flags & IFF_UP) != 0
                let isLoopback = (flags & IFF_LOOPBACK) != 0
                guard isUp && !isLoopback else { continue }
                var hostname = [CChar](repeating: 0, count: Int(NI_MAXHOST))
                getnameinfo(
                    interface.ifa_addr,
                    socklen_t(interface.ifa_addr.pointee.sa_len),
                    &hostname,
                    socklen_t(hostname.count),
                    nil,
                    socklen_t(0),
                    NI_NUMERICHOST
                )
                let endIdx = hostname.firstIndex(of: 0) ?? hostname.count
                let ip = String(decoding: hostname.prefix(endIdx).map { UInt8(bitPattern: $0) }, as: UTF8.self)
                if !ip.isEmpty && !ip.hasPrefix("169.254.") && !addresses.contains(ip) {
                    addresses.append(ip)
                }
            }
        }
        return addresses
    }
}
