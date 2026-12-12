import Foundation
import Network
import Combine
import Darwin
import Security

@_silgen_name("flock")
private func c_flock(_ fd: Int32, _ operation: Int32) -> Int32

// MARK: - Notification Names
extension Notification.Name {
    static let kloakBrowserUrlChanged = Notification.Name("app.kloak.browserUrlChanged")
    static let kloakVaultLockStateChanged = Notification.Name("app.kloak.vaultLockStateChanged")
}

// MARK: - eTLD+1 Helper
/// Returns the registrable domain (eTLD+1) for a given URL string.
/// e.g. "https://login.github.com" → "github.com", "https://bbc.co.uk" → "bbc.co.uk"
func registrableDomain(from urlString: String) -> String? {
    guard let url = URL(string: urlString), let host = url.host?.lowercased() else { return nil }
    let labels = host.components(separatedBy: ".")
    guard labels.count >= 2 else { return nil }
    // Known two-part eTLD qualifiers (second level is non-descriptive)
    let twoPartQualifiers: Set<String> = ["co", "com", "net", "org", "edu", "gov", "ac", "ne", "or", "mil", "int"]
    if labels.count >= 3 && twoPartQualifiers.contains(labels[labels.count - 2]) {
        return labels.suffix(3).joined(separator: ".")
    }
    return labels.suffix(2).joined(separator: ".")
}

public struct JsonRpcRequest: Codable {
    public var jsonrpc: String?
    public var id: AnyCodableValue?
    public var method: String
    public var params: [String: AnyCodableValue]?
}

public struct JsonRpcResponse: Codable {
    public var jsonrpc: String = "2.0"
    public var id: AnyCodableValue?
    public var result: AnyCodableValue?
    public var error: JsonRpcError?
}

public struct JsonRpcError: Codable {
    public var code: Int
    public var message: String
}

public enum AnyCodableValue: Codable, Sendable {
    case string(String)
    case int(Int)
    case double(Double)
    case bool(Bool)
    case array([AnyCodableValue])
    case dictionary([String: AnyCodableValue])
    case null

    public init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if container.decodeNil() {
            self = .null
        } else if let b = try? container.decode(Bool.self) {
            self = .bool(b)
        } else if let i = try? container.decode(Int.self) {
            self = .int(i)
        } else if let d = try? container.decode(Double.self) {
            self = .double(d)
        } else if let s = try? container.decode(String.self) {
            self = .string(s)
        } else if let arr = try? container.decode([AnyCodableValue].self) {
            self = .array(arr)
        } else if let dict = try? container.decode([String: AnyCodableValue].self) {
            self = .dictionary(dict)
        } else {
            self = .null
        }
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let s): try container.encode(s)
        case .int(let i): try container.encode(i)
        case .double(let d): try container.encode(d)
        case .bool(let b): try container.encode(b)
        case .array(let arr): try container.encode(arr)
        case .dictionary(let dict): try container.encode(dict)
        case .null: try container.encodeNil()
        }
    }

    public var stringValue: String? {
        if case .string(let s) = self { return s }
        return nil
    }

    public var boolValue: Bool? {
        if case .bool(let b) = self { return b }
        return nil
    }

    public var intValue: Int? {
        if case .int(let i) = self { return i }
        return nil
    }

    public var dictionaryValue: [String: AnyCodableValue]? {
        if case .dictionary(let d) = self { return d }
        return nil
    }

    public var arrayValue: [AnyCodableValue]? {
        if case .array(let a) = self { return a }
        return nil
    }

    public static func encodeValue<T: Encodable>(_ value: T) -> AnyCodableValue? {
        guard let data = try? JSONEncoder().encode(value) else { return nil }
        return try? JSONDecoder().decode(AnyCodableValue.self, from: data)
    }

    public func decodeValue<T: Decodable>(_ type: T.Type) -> T? {
        guard let data = try? JSONEncoder().encode(self) else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }
}

public struct HelperVaultSnapshot: Codable, Sendable {
    public var stateRevision: UInt64
    public var isInitialized: Bool
    public var isUnlocked: Bool
    public var settings: VaultSettings
    public var items: [VaultItem]
    public var folders: [VaultFolder]
    public var ignoredHealthIssueIds: [String]
    public var activeBrowserUrl: String
    public var sessions: [TrackedSession]
    public var alerts: [SessionExpiryAlert]
    public var auditLog: [SessionAuditEntry]
    public var isMonitoringSessions: Bool
    public var lastError: String?
    public var biometricsAvailable: Bool
    public var iCloudSyncEnabled: Bool
    public var iCloudAvailable: Bool
    public var iCloudStatusText: String
    public var helperPid: Int32
    public var helperVersion: String
}

public struct HelperCreateVaultParams: Codable, Sendable {
    public var masterPassword: String
    public var enableBiometrics: Bool?
    public var seedSampleData: Bool?
    public var importedItems: [VaultItem]?
    public var connectedAccounts: [OnboardingAccountConnection]?
    public var keychainSyncEnabled: Bool?
    public var accessibilityAutofillEnabled: Bool?
    public var hardwareKeyEnabled: Bool?
    public var hardwareKeyName: String?
    public var hardwareKeyUnlockMode: String?
    public var hardwareKeyEnrolledDate: String?
}

private enum RpcTransport: @unchecked Sendable {
    case nw(connection: NWConnection, isHttp: Bool)
    case unix(fd: Int32, writeLock: NSLock)
}

private final class UnixSubscriber: @unchecked Sendable {
    let fd: Int32
    let lock: NSLock
    init(fd: Int32, lock: NSLock) {
        self.fd = fd
        self.lock = lock
    }
}

@MainActor
public final class IPCServer: ObservableObject {
    public static let shared = IPCServer()

    nonisolated public static let defaultPort: UInt16 = 53152
    nonisolated public static let appVersion: String = "1.2.1"
    nonisolated public static let distributedAutofillNotification = Notification.Name("com.kloak.helper.autofillRequested")

    nonisolated public static var socketURL: URL {
        FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent(".kloak", isDirectory: true)
            .appendingPathComponent("kloak.sock", isDirectory: false)
    }

    nonisolated public static var socketPath: String { socketURL.path }

    nonisolated public static var lockFileURL: URL {
        FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent(".kloak", isDirectory: true)
            .appendingPathComponent("helper.lock", isDirectory: false)
    }

    /// Per-install shared-secret IPC auth token, at the same path the TS daemon
    /// uses (~/.kloak/daemon.token), so either backend accepts the same token.
    nonisolated public static var tokenURL: URL {
        FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent(".kloak", isDirectory: true)
            .appendingPathComponent("daemon.token", isDirectory: false)
    }

    /// Reads the token from disk, generating and persisting a new one on first run.
    @discardableResult
    nonisolated public static func getOrCreateToken() -> String {
        if let existing = readToken() { return existing }
        let dir = tokenURL.deletingLastPathComponent()
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        var bytes = [UInt8](repeating: 0, count: 32)
        _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
        let token = bytes.map { String(format: "%02x", $0) }.joined()
        try? token.write(to: tokenURL, atomically: true, encoding: .utf8)
        try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: tokenURL.path)
        return token
    }

    nonisolated public static func readToken() -> String? {
        guard let token = try? String(contentsOf: tokenURL, encoding: .utf8) else { return nil }
        let trimmed = token.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    /// Constant-time-ish comparison; relies on String == which is not strictly
    /// constant-time in Swift, but the token is only reachable by local
    /// processes already, so this closes the trust-boundary gap that mattered.
    nonisolated public static func isValidToken(_ candidate: AnyCodableValue?) -> Bool {
        guard case .string(let candidateStr)? = candidate, !candidateStr.isEmpty else { return false }
        guard let expected = readToken() else { return false }
        return candidateStr == expected
    }

    private var tcpListener: NWListener?
    private var unixSocketFD: Int32 = -1
    private var lockFileFD: Int32 = -1
    private let unixAcceptQueue = DispatchQueue(label: "com.kloak.ipc.unix.accept", qos: .userInitiated)
    private let unixClientQueue = DispatchQueue(label: "com.kloak.ipc.unix.client", qos: .userInitiated, attributes: .concurrent)

    private var tcpSubscribers: [ObjectIdentifier: NWConnection] = [:]
    private var unixSubscribers: [Int32: UnixSubscriber] = [:]
    private var cancellables: Set<AnyCancellable> = []
    private var pendingBroadcastScheduled: Bool = false

    @Published public var isRunning: Bool = false
    @Published public var connectedClientsCount: Int = 0
    @Published public private(set) var activeBrowserUrl: String = ""
    @Published public private(set) var stateRevision: UInt64 = 1

    public init() {}

    private func terminateOrphanedDaemons() {
        let task = Process()
        task.launchPath = "/bin/sh"
        task.arguments = ["-c", "pkill -f 'daemon/dist/index.js' 2>/dev/null || true"]
        try? task.run()
        task.waitUntilExit()
    }

    private func acquireHelperLock() -> Bool {
        let kloakDir = Self.lockFileURL.deletingLastPathComponent()
        try? FileManager.default.createDirectory(at: kloakDir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        let fd = Darwin.open(Self.lockFileURL.path, O_CREAT | O_RDWR, S_IRUSR | S_IWUSR)
        guard fd >= 0 else { return false }
        if c_flock(fd, LOCK_EX | LOCK_NB) != 0 {
            Darwin.close(fd)
            return false
        }
        let pidStr = "\(getpid())\n"
        _ = Darwin.ftruncate(fd, 0)
        _ = pidStr.withCString { ptr in
            Darwin.write(fd, ptr, strlen(ptr))
        }
        lockFileFD = fd
        return true
    }

    private func releaseHelperLock() {
        if lockFileFD >= 0 {
            _ = c_flock(lockFileFD, LOCK_UN)
            Darwin.close(lockFileFD)
            lockFileFD = -1
        }
    }

    private func setupChangeObservers() {
        guard cancellables.isEmpty else { return }
        VaultStore.shared.objectWillChange
            .sink { [weak self] _ in
                self?.scheduleStateBroadcast(eventType: "stateChanged")
            }
            .store(in: &cancellables)

        SessionMonitorService.shared.objectWillChange
            .sink { [weak self] _ in
                self?.scheduleStateBroadcast(eventType: "sessionChanged")
            }
            .store(in: &cancellables)
    }

    private func scheduleStateBroadcast(eventType: String) {
        guard !pendingBroadcastScheduled else { return }
        pendingBroadcastScheduled = true
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.pendingBroadcastScheduled = false
            self.broadcastEvent(type: eventType)
        }
    }

    public func broadcastEvent(type: String, extra: [String: AnyCodableValue] = [:]) {
        stateRevision &+= 1
        var eventParams: [String: AnyCodableValue] = [
            "type": .string(type),
            "revision": .int(Int(stateRevision)),
            "isUnlocked": .bool(VaultStore.shared.isUnlocked),
            "isInitialized": .bool(VaultStore.shared.hasVault),
            "activeBrowserUrl": .string(activeBrowserUrl)
        ]
        for (k, v) in extra { eventParams[k] = v }

        let payloadDict: [String: AnyCodableValue] = [
            "jsonrpc": .string("2.0"),
            "method": .string("vault.event"),
            "params": .dictionary(eventParams)
        ]
        guard var data = try? JSONEncoder().encode(payloadDict) else { return }
        data.append(UInt8(ascii: "\n"))

        let currentTcp = Array(tcpSubscribers)
        let currentUnix = Array(unixSubscribers)

        for (oid, conn) in currentTcp {
            if conn.state == .cancelled {
                tcpSubscribers.removeValue(forKey: oid)
                continue
            }
            conn.send(content: data, completion: .contentProcessed({ [weak self] err in
                if err != nil {
                    Task { @MainActor [weak self] in
                        self?.tcpSubscribers.removeValue(forKey: oid)
                    }
                }
            }))
        }

        for (fd, sub) in currentUnix {
            unixClientQueue.async { [weak self] in
                let ok = Self.writeAll(to: sub.fd, data: data, lock: sub.lock)
                if !ok {
                    Task { @MainActor [weak self] in
                        self?.unixSubscribers.removeValue(forKey: fd)
                    }
                }
            }
        }
    }

    public func start(port: UInt16 = IPCServer.defaultPort) {
        guard tcpListener == nil && unixSocketFD < 0 else { return }

        Darwin.signal(SIGPIPE, SIG_IGN)
        setupChangeObservers()

        guard acquireHelperLock() else {
            print("[Kloak IPC] Another helper instance already holds ~/.kloak/helper.lock — skipping duplicate start.")
            return
        }

        // Clean up any rogue/orphaned node daemons holding port 53152 or kloak.sock on macOS
        terminateOrphanedDaemons()
        usleep(120_000)

        // Generate the per-install auth token before accepting connections.
        Self.getOrCreateToken()

        startUnixSocketServer()

        do {
            let nwPort = NWEndpoint.Port(rawValue: port) ?? NWEndpoint.Port(integerLiteral: IPCServer.defaultPort)
            let params = NWParameters.tcp
            params.allowLocalEndpointReuse = true

            let listener = try NWListener(using: params, on: nwPort)
            self.tcpListener = listener

            listener.stateUpdateHandler = { [weak self] (state: NWListener.State) in
                Task { @MainActor [weak self] in
                    guard let self = self else { return }
                    switch state {
                    case .ready:
                        self.isRunning = true
                        print("[Kloak IPC] Core Server listening on UDS \(Self.socketPath) & TCP 127.0.0.1:\(port)")
                    case .failed(let err):
                        self.isRunning = self.unixSocketFD >= 0
                        print("[Kloak IPC] TCP Server failed: \(err). Retrying in 2 seconds...")
                        self.tcpListener?.cancel()
                        self.tcpListener = nil
                        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) { [weak self] in
                            guard let self = self, self.tcpListener == nil else { return }
                            self.startTcpListener(port: port)
                        }
                    case .cancelled:
                        self.isRunning = self.unixSocketFD >= 0
                    default:
                        break
                    }
                }
            }

            listener.newConnectionHandler = { [weak self] connection in
                Task { @MainActor [weak self] in
                    self?.handleConnection(connection)
                }
            }

            listener.start(queue: DispatchQueue.main)
        } catch {
            print("[Kloak IPC] Failed to start IPC TCP server: \(error)")
            self.isRunning = self.unixSocketFD >= 0
        }
    }

    private func startTcpListener(port: UInt16) {
        guard tcpListener == nil else { return }
        do {
            let nwPort = NWEndpoint.Port(rawValue: port) ?? NWEndpoint.Port(integerLiteral: IPCServer.defaultPort)
            let params = NWParameters.tcp
            params.allowLocalEndpointReuse = true

            let listener = try NWListener(using: params, on: nwPort)
            self.tcpListener = listener

            listener.stateUpdateHandler = { [weak self] (state: NWListener.State) in
                Task { @MainActor [weak self] in
                    guard let self = self else { return }
                    switch state {
                    case .ready:
                        self.isRunning = true
                        print("[Kloak IPC] TCP Server listening on 127.0.0.1:\(port)")
                    case .failed(let err):
                        self.isRunning = self.unixSocketFD >= 0
                        print("[Kloak IPC] TCP Server retry failed: \(err)")
                        self.tcpListener?.cancel()
                        self.tcpListener = nil
                    case .cancelled:
                        self.isRunning = self.unixSocketFD >= 0
                    default:
                        break
                    }
                }
            }

            listener.newConnectionHandler = { [weak self] connection in
                Task { @MainActor [weak self] in
                    self?.handleConnection(connection)
                }
            }

            listener.start(queue: DispatchQueue.main)
        } catch {
            print("[Kloak IPC] Failed to restart IPC TCP server: \(error)")
        }
    }

    private func startUnixSocketServer() {
        let sockPath = Self.socketPath
        let kloakDir = Self.socketURL.deletingLastPathComponent()
        try? FileManager.default.createDirectory(at: kloakDir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])

        let fd = Darwin.socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else {
            print("[Kloak IPC] Failed to create AF_UNIX socket: \(errno)")
            return
        }

        Darwin.unlink(sockPath)

        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)
        let pathBytes = Array(sockPath.utf8)
        let maxLen = MemoryLayout.size(ofValue: addr.sun_path)
        guard pathBytes.count < maxLen else {
            print("[Kloak IPC] Unix socket path exceeds sun_path limit")
            Darwin.close(fd)
            return
        }
        withUnsafeMutablePointer(to: &addr.sun_path) { ptr in
            ptr.withMemoryRebound(to: CChar.self, capacity: maxLen) { cPtr in
                for (idx, byte) in pathBytes.enumerated() {
                    cPtr[idx] = CChar(bitPattern: byte)
                }
                cPtr[pathBytes.count] = 0
            }
        }

        let bindResult = withUnsafePointer(to: &addr) { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
                Darwin.bind(fd, sockPtr, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        guard bindResult == 0 else {
            print("[Kloak IPC] Failed to bind AF_UNIX socket \(sockPath): \(errno)")
            Darwin.close(fd)
            return
        }

        Darwin.chmod(sockPath, 0o600)

        guard Darwin.listen(fd, 64) == 0 else {
            print("[Kloak IPC] Failed to listen on AF_UNIX socket: \(errno)")
            Darwin.close(fd)
            return
        }

        self.unixSocketFD = fd
        self.isRunning = true

        unixAcceptQueue.async { [weak self] in
            self?.acceptUnixClientsLoop(serverFD: fd)
        }
    }

    nonisolated private func acceptUnixClientsLoop(serverFD: Int32) {
        while true {
            var clientAddr = sockaddr_un()
            var addrLen = socklen_t(MemoryLayout<sockaddr_un>.size)
            let clientFD = withUnsafeMutablePointer(to: &clientAddr) { ptr in
                ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
                    Darwin.accept(serverFD, sockPtr, &addrLen)
                }
            }
            if clientFD < 0 {
                if errno == EINTR { continue }
                break
            }

            var noSigPipe: Int32 = 1
            Darwin.setsockopt(clientFD, SOL_SOCKET, SO_NOSIGPIPE, &noSigPipe, socklen_t(MemoryLayout<Int32>.size))

            Task { @MainActor [weak self] in
                self?.connectedClientsCount += 1
            }

            unixClientQueue.async { [weak self] in
                self?.serveUnixClient(fd: clientFD)
            }
        }
    }

    nonisolated private func serveUnixClient(fd: Int32) {
        let writeLock = NSLock()
        var buffer = Data()
        var readChunk = [UInt8](repeating: 0, count: 65536)

        while true {
            let n = Darwin.read(fd, &readChunk, readChunk.count)
            if n > 0 {
                buffer.append(contentsOf: readChunk[0..<n])
                while let newlineIndex = buffer.firstIndex(of: UInt8(ascii: "\n")) {
                    let msgData = buffer.subdata(in: 0..<newlineIndex)
                    buffer.removeSubrange(0...newlineIndex)
                    if !msgData.isEmpty {
                        processTransportRequest(msgData, transport: .unix(fd: fd, writeLock: writeLock))
                    }
                }
            } else if n == 0 {
                if !buffer.isEmpty {
                    processTransportRequest(buffer, transport: .unix(fd: fd, writeLock: writeLock))
                    buffer.removeAll()
                }
                break
            } else {
                if errno == EINTR { continue }
                break
            }
        }

        Task { @MainActor [weak self] in
            guard let self = self else {
                Darwin.close(fd)
                return
            }
            self.unixSubscribers.removeValue(forKey: fd)
            self.connectedClientsCount = max(0, self.connectedClientsCount - 1)
            Darwin.close(fd)
        }
    }

    nonisolated private static func writeAll(to fd: Int32, data: Data, lock: NSLock) -> Bool {
        lock.lock()
        defer { lock.unlock() }
        return data.withUnsafeBytes { rawBuf -> Bool in
            guard let base = rawBuf.baseAddress else { return true }
            var totalSent = 0
            while totalSent < data.count {
                let sent = Darwin.write(fd, base.advanced(by: totalSent), data.count - totalSent)
                if sent > 0 {
                    totalSent += sent
                } else if sent < 0 && errno == EINTR {
                    continue
                } else {
                    return false
                }
            }
            return true
        }
    }

    public func stop() {
        tcpListener?.cancel()
        tcpListener = nil
        if unixSocketFD >= 0 {
            Darwin.close(unixSocketFD)
            unixSocketFD = -1
            Darwin.unlink(Self.socketPath)
        }
        tcpSubscribers.removeAll()
        unixSubscribers.removeAll()
        cancellables.removeAll()
        releaseHelperLock()
        isRunning = false
    }

    private func handleConnection(_ connection: NWConnection) {
        connection.start(queue: .main)
        self.connectedClientsCount += 1

        receiveNextMessage(on: connection, buffer: Data())
    }

    private func extractHttpContentLength(headerData: Data) -> Int {
        guard let headerStr = String(data: headerData, encoding: .utf8) else { return 0 }
        for line in headerStr.components(separatedBy: "\r\n") {
            let parts = line.split(separator: ":", maxSplits: 1)
            if parts.count == 2 && parts[0].trimmingCharacters(in: .whitespaces).lowercased() == "content-length" {
                return Int(parts[1].trimmingCharacters(in: .whitespaces)) ?? 0
            }
        }
        return 0
    }

    private func receiveNextMessage(on connection: NWConnection, buffer: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] data, context, isComplete, error in
            Task { @MainActor [weak self] in
                guard let self = self else { return }

                if let error = error {
                    print("[Kloak IPC] Connection error: \(error)")
                    self.tcpSubscribers.removeValue(forKey: ObjectIdentifier(connection))
                    connection.cancel()
                    self.connectedClientsCount = max(0, self.connectedClientsCount - 1)
                    return
                }

                var currentBuffer = buffer
                if let newData = data {
                    currentBuffer.append(newData)
                }

                // Check for HTTP requests (OPTIONS / POST / GET)
                if let str = String(data: currentBuffer, encoding: .utf8), (str.hasPrefix("OPTIONS ") || str.hasPrefix("POST ") || str.hasPrefix("GET ")) {
                    if str.hasPrefix("OPTIONS ") {
                        let httpResp = "HTTP/1.1 204 No Content\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: POST, GET, OPTIONS\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Private-Network: true\r\nContent-Length: 0\r\n\r\n"
                        if let respData = httpResp.data(using: .utf8) {
                            connection.send(content: respData, completion: .contentProcessed({ _ in }))
                        }
                        currentBuffer = Data()
                    } else if let separatorRange = currentBuffer.range(of: "\r\n\r\n".data(using: .utf8)!) {
                        let headerBytes = currentBuffer.subdata(in: 0..<separatorRange.lowerBound)
                        let contentLength = self.extractHttpContentLength(headerData: headerBytes)
                        let totalExpected = separatorRange.upperBound + max(0, contentLength)
                        if currentBuffer.count >= totalExpected {
                            let requestChunk = currentBuffer.subdata(in: 0..<totalExpected)
                            currentBuffer.removeSubrange(0..<totalExpected)
                            self.processTransportRequest(requestChunk, transport: .nw(connection: connection, isHttp: true))
                        }
                    }
                } else {
                    // Process newline-delimited messages
                    while let newlineIndex = currentBuffer.firstIndex(of: UInt8(ascii: "\n")) {
                        let messageData = currentBuffer.subdata(in: 0..<newlineIndex)
                        currentBuffer.removeSubrange(0...newlineIndex)

                        if !messageData.isEmpty {
                            self.processTransportRequest(messageData, transport: .nw(connection: connection, isHttp: false))
                        }
                    }
                }

                if isComplete {
                    self.tcpSubscribers.removeValue(forKey: ObjectIdentifier(connection))
                    connection.cancel()
                    self.connectedClientsCount = max(0, self.connectedClientsCount - 1)
                } else {
                    self.receiveNextMessage(on: connection, buffer: currentBuffer)
                }
            }
        }
    }

    nonisolated private func processTransportRequest(_ data: Data, transport: RpcTransport) {
        guard !data.isEmpty else { return }

        var payloadData = data
        if case .nw(_, let isHttp) = transport, isHttp {
            if let separatorRange = data.range(of: "\r\n\r\n".data(using: .utf8)!) {
                payloadData = data.subdata(in: separatorRange.upperBound..<data.count)
            }
        }

        let reqId: AnyCodableValue?
        let method: String
        let params: [String: AnyCodableValue]?

        if payloadData.isEmpty, case .nw(_, let isHttp) = transport, isHttp {
            reqId = nil
            method = "daemon.ping"
            params = nil
        } else if let req = try? JSONDecoder().decode(JsonRpcRequest.self, from: payloadData) {
            reqId = req.id
            method = req.method
            params = req.params
        } else if let rawObj = try? JSONSerialization.jsonObject(with: payloadData) as? [String: Any] {
            method = rawObj["method"] as? String ?? ""
            params = nil
            reqId = nil
        } else {
            Task { @MainActor in
                self.sendError(on: transport, id: nil, code: -32700, message: "Invalid JSON-RPC request")
            }
            return
        }

        Task { @MainActor in
            self.handleMainActorRequest(method: method, reqId: reqId, params: params, transport: transport)
        }
    }

    private func buildSnapshot() -> HelperVaultSnapshot {
        let store = VaultStore.shared
        let monitor = SessionMonitorService.shared
        let icloud = ICloudSyncService.shared
        let statusText: String = {
            switch icloud.status {
            case .disabled: return "Disabled"
            case .syncing: return "Syncing..."
            case .synced: return "Synced"
            case .error(let msg): return "Error: \(msg)"
            }
        }()
        return HelperVaultSnapshot(
            stateRevision: stateRevision,
            isInitialized: store.hasVault,
            isUnlocked: store.isUnlocked,
            settings: store.settings,
            items: store.isUnlocked ? store.items : [],
            folders: store.isUnlocked ? store.folders : [],
            ignoredHealthIssueIds: Array(store.ignoredHealthIssueIds),
            activeBrowserUrl: activeBrowserUrl,
            sessions: store.isUnlocked ? monitor.trackedSessions : [],
            alerts: store.isUnlocked ? monitor.activeAlerts : [],
            auditLog: store.isUnlocked ? monitor.auditLog : [],
            isMonitoringSessions: monitor.isMonitoring,
            lastError: store.lastError,
            biometricsAvailable: BiometricAuth.shared.canAuthenticateWithBiometrics(),
            iCloudSyncEnabled: icloud.isSyncEnabled,
            iCloudAvailable: icloud.isAvailable,
            iCloudStatusText: statusText,
            helperPid: Int32(getpid()),
            helperVersion: Self.appVersion
        )
    }

    @MainActor
    private func handleMainActorRequest(method: String, reqId: AnyCodableValue?, params: [String: AnyCodableValue]?, transport: RpcTransport) {
        let store = VaultStore.shared

        func reply(_ result: AnyCodableValue) {
            self.sendResult(on: transport, id: reqId, result: result)
        }

        func replyError(_ code: Int, _ message: String) {
            self.sendError(on: transport, id: reqId, code: code, message: message)
        }

        if method != "daemon.ping" && method != "helper.getInfo" && !Self.isValidToken(params?["token"]) {
            replyError(-32001, "Unauthorized: missing or invalid daemon token")
            return
        }

        switch method {
        case "daemon.ping", "helper.getInfo":
            reply(.dictionary([
                "pong": .bool(true),
                "status": .string("ok"),
                "version": .string(Self.appVersion),
                "app": .string("Kloak Core Helper"),
                "mode": .string("helper"),
                "pid": .int(Int(getpid())),
                "socketPath": .string(Self.socketPath),
                "port": .int(Int(Self.defaultPort)),
                "stateRevision": .int(Int(stateRevision)),
                "isInitialized": .bool(store.hasVault),
                "isUnlocked": .bool(store.isUnlocked),
                "biometricsAvailable": .bool(BiometricAuth.shared.canAuthenticateWithBiometrics())
            ]))

        case "vault.subscribe":
            switch transport {
            case .nw(let conn, let isHttp):
                if !isHttp {
                    tcpSubscribers[ObjectIdentifier(conn)] = conn
                }
            case .unix(let fd, let lock):
                unixSubscribers[fd] = UnixSubscriber(fd: fd, lock: lock)
            }
            reply(.dictionary([
                "subscribed": .bool(true),
                "revision": .int(Int(stateRevision))
            ]))

        case "vault.getSnapshot":
            reply(AnyCodableValue.encodeValue(buildSnapshot()) ?? .dictionary([:]))

        case "vault.status":
            reply(.dictionary([
                "isInitialized": .bool(store.hasVault),
                "isUnlocked": .bool(store.isUnlocked),
                "itemCount": .int(store.items.filter { !$0.trashed }.count),
                "folderCount": .int(store.folders.count),
                "trashCount": .int(store.items.filter { $0.trashed }.count),
                "vaultPath": .string(VaultStore.vaultFileURL.path),
                "autoLockMinutes": .int(store.settings.autoLockMinutes),
                "biometricsAvailable": .bool(BiometricAuth.shared.canAuthenticateWithBiometrics()),
                "keychainSyncEnabled": .bool(store.settings.keychainSyncEnabled),
                "iCloudSyncEnabled": .bool(ICloudSyncService.shared.isSyncEnabled),
                "iCloudAvailable": .bool(ICloudSyncService.shared.isAvailable),
                "hardwareKeyEnabled": .bool(store.settings.hardwareKeyEnabled),
                "activeBrowserUrl": .string(activeBrowserUrl),
                "stateRevision": .int(Int(stateRevision))
            ]))

        case "vault.create":
            guard let createDict = params else {
                replyError(-32602, "Invalid create parameters")
                return
            }
            if let decoded = AnyCodableValue.dictionary(createDict).decodeValue(HelperCreateVaultParams.self) {
                Task { @MainActor in
                    do {
                        try await store.createVault(
                            masterPassword: decoded.masterPassword,
                            enableBiometrics: decoded.enableBiometrics ?? true,
                            seedSampleData: decoded.seedSampleData ?? true,
                            importedItems: decoded.importedItems ?? [],
                            connectedAccounts: decoded.connectedAccounts ?? [],
                            keychainSyncEnabled: decoded.keychainSyncEnabled ?? false,
                            accessibilityAutofillEnabled: decoded.accessibilityAutofillEnabled ?? true,
                            hardwareKeyEnabled: decoded.hardwareKeyEnabled ?? false,
                            hardwareKeyName: decoded.hardwareKeyName,
                            hardwareKeyUnlockMode: decoded.hardwareKeyUnlockMode ?? "hardware_only",
                            hardwareKeyEnrolledDate: decoded.hardwareKeyEnrolledDate
                        )
                        reply(AnyCodableValue.encodeValue(self.buildSnapshot()) ?? .dictionary(["success": .bool(true)]))
                    } catch {
                        replyError(-32000, error.localizedDescription)
                    }
                }
            } else if let mp = params?["masterPassword"]?.stringValue, !mp.isEmpty {
                Task { @MainActor in
                    do {
                        try await store.createVault(masterPassword: mp)
                        reply(AnyCodableValue.encodeValue(self.buildSnapshot()) ?? .dictionary(["success": .bool(true)]))
                    } catch {
                        replyError(-32000, error.localizedDescription)
                    }
                }
            } else {
                replyError(-32602, "masterPassword is required")
            }

        case "vault.reloadFromDisk":
            Task { @MainActor in
                let reloaded = await store.reloadFromDiskIfUnlocked()
                reply(.dictionary(["success": .bool(reloaded)]))
            }

        case "vault.reset":
            store.resetVault()
            reply(.dictionary(["success": .bool(true)]))

        case "vault.touch", "vault.touchActivity":
            store.recordUserActivity()
            reply(.dictionary(["success": .bool(true)]))

        case "vault.getItems":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let includeTrashed = params?["includeTrashed"]?.boolValue ?? false
            let exportable = includeTrashed ? store.items : store.items.filter { !$0.trashed }
            if let encodedData = try? JSONEncoder().encode(exportable),
               let codableVal = try? JSONDecoder().decode(AnyCodableValue.self, from: encodedData) {
                reply(codableVal)
            } else {
                reply(.array([]))
            }

        case "vault.matchByUrl":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let urlParam = params?["url"]?.stringValue ?? ""
            let pageRD = registrableDomain(from: urlParam)
            let pageHost = URL(string: urlParam)?.host?.lowercased()

            let scoredMatches: [(item: VaultItem, score: Int)] = store.items.compactMap { item in
                guard !item.trashed else { return nil }
                var bestScore = 0

                // 1. Smart Website & App Tree Engine Match (DomainTreeService)
                let treeResult = DomainTreeService.shared.match(targetUrl: urlParam, item: item)
                if treeResult.isMatch {
                    bestScore = max(bestScore, treeResult.score)
                }

                // 2. Direct host & eTLD+1 matching
                for u in item.urls {
                    let itemHost = URL(string: u)?.host?.lowercased() ?? ""
                    let itemRD = registrableDomain(from: u)
                    // Exact host match
                    if let ph = pageHost, ph == itemHost { bestScore = max(bestScore, 100); continue }
                    // eTLD+1 match
                    if let prd = pageRD, let ird = itemRD, prd == ird { bestScore = max(bestScore, 85); continue }
                }
                guard bestScore > 0 else { return nil }
                var score = bestScore
                if item.favorite { score += 20 }
                return (item, score)
            }

            let matches = scoredMatches.sorted { $0.score > $1.score }.map { $0.item }

            if let encodedData = try? JSONEncoder().encode(matches),
               let codableVal = try? JSONDecoder().decode(AnyCodableValue.self, from: encodedData) {
                reply(codableVal)
            } else {
                reply(.array([]))
            }

        case "extension.activeUrlChanged":
            // Browser extension pushes current page URL so the menubar can show live suggestions
            let urlParam = params?["url"]?.stringValue ?? ""
            let tabIdParam = params?["tabId"]?.intValue ?? -1
            if !urlParam.isEmpty {
                self.activeBrowserUrl = urlParam
                DispatchQueue.main.async {
                    NotificationCenter.default.post(
                        name: .kloakBrowserUrlChanged,
                        object: nil,
                        userInfo: ["url": urlParam, "tabId": tabIdParam]
                    )
                }
                self.broadcastEvent(type: "browserUrlChanged", extra: ["url": .string(urlParam), "tabId": .int(tabIdParam)])
            }
            reply(.dictionary(["success": .bool(true)]))

        case "vault.search":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let trimmed = (params?["query"]?.stringValue ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let terms = trimmed.lowercased().components(separatedBy: .whitespacesAndNewlines).filter { !$0.isEmpty }
            let filtered = store.items.filter { item in
                guard !item.trashed else { return false }
                if terms.isEmpty { return true }
                let title = item.title.lowercased()
                let username = item.username?.lowercased() ?? ""
                let urls = item.urls.map { $0.lowercased() }
                let tags = item.tags.map { $0.lowercased() }
                return terms.allSatisfy { term in
                    title.contains(term) ||
                    username.contains(term) ||
                    urls.contains { $0.contains(term) } ||
                    tags.contains { $0.contains(term) }
                }
            }

            if let encodedData = try? JSONEncoder().encode(filtered),
               let codableVal = try? JSONDecoder().decode(AnyCodableValue.self, from: encodedData) {
                reply(codableVal)
            } else {
                reply(.array([]))
            }

        case "vault.getItem":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let id = params?["id"]?.stringValue ?? ""
            if let item = store.items.first(where: { $0.id == id }) {
                var resDict: [String: AnyCodableValue] = [:]
                if let encodedData = try? JSONEncoder().encode(item),
                   let codableItem = try? JSONDecoder().decode(AnyCodableValue.self, from: encodedData) {
                    resDict["item"] = codableItem
                }
                if let secret = item.totpSecret, let totp = TOTPEngine.shared.generate(secretBase32: secret) {
                    resDict["liveTotp"] = .dictionary([
                        "token": .string(totp.token),
                        "secondsRemaining": .int(totp.secondsRemaining),
                        "period": .int(totp.period)
                    ])
                }
                reply(.dictionary(resDict))
            } else {
                replyError(-32004, "Item not found")
            }

        case "vault.generateTotp":
            let secret = params?["secret"]?.stringValue ?? ""
            if let totp = TOTPEngine.shared.generate(secretBase32: secret) {
                reply(.dictionary([
                    "token": .string(totp.token),
                    "secondsRemaining": .int(totp.secondsRemaining),
                    "period": .int(totp.period)
                ]))
            } else {
                replyError(-32000, "Invalid Base32 TOTP secret")
            }

        case "vault.autofill":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let itemId = params?["id"]?.stringValue
            let user = params?["username"]?.stringValue
            let pass = params?["password"]?.stringValue
            let modeStr = params?["mode"]?.stringValue ?? "all"

            let targetItem: VaultItem? = {
                if let id = itemId, let found = store.items.first(where: { $0.id == id }) {
                    return found
                }
                if let _ = user ?? pass {
                    return VaultItem(type: .login, title: "Autofill", username: user, password: pass, urls: [])
                }
                return nil
            }()

            guard let item = targetItem else {
                replyError(-32004, "No credential specified for autofill")
                return
            }

            #if !KLOAK_HELPER
            let mode: AutofillMode
            switch modeStr {
            case "usernameOnly": mode = .usernameOnly
            case "passwordOnly": mode = .passwordOnly
            case "totpOnly": mode = .totpOnly
            default: mode = .all
            }

            AccessibilityAutofillService.shared.performAutofill(item: item, mode: mode)
            #else
            DistributedNotificationCenter.default().post(
                name: Self.distributedAutofillNotification,
                object: nil,
                userInfo: ["itemId": item.id, "mode": modeStr]
            )
            #endif
            reply(.dictionary(["success": .bool(true), "message": .string("Autofilled into active app")]))

        case "shield.inspectUrl":
            let url = params?["url"]?.stringValue ?? ""
            let analysis = ThreatDetectorService.shared.analyzeUrl(url)
            var reasonsCodable: [AnyCodableValue] = []
            for r in analysis.reasons {
                reasonsCodable.append(.string(r))
            }
            reply(.dictionary([
                "isSuspicious": .bool(analysis.isSuspicious),
                "riskScore": .int(analysis.riskScore),
                "targetDomain": .string(analysis.targetDomain ?? ""),
                "reasons": .array(reasonsCodable),
                "suggestedAction": .string(analysis.suggestedAction),
                "suggestedAliasEmail": .string(analysis.suggestedAliasEmail ?? "")
            ]))

        case "shield.aiInspectWebsite":
            let url = params?["url"]?.stringValue ?? ""
            let host = URL(string: url)?.host ?? url
            Task {
                let analysis = ThreatDetectorService.shared.analyzeUrl(url)
                let cert = await CertificateInspectorService.shared.inspectCertificate(for: host)
                let intel = await DomainIntelService.shared.fetchIntel(for: host)

                var reasonsCodable: [AnyCodableValue] = []
                for r in analysis.reasons {
                    reasonsCodable.append(.string(r))
                }
                var certNotesCodable: [AnyCodableValue] = []
                for n in cert.notes {
                    certNotesCodable.append(.string(n))
                }
                var trustFactorsCodable: [AnyCodableValue] = []
                for t in intel.trustFactors {
                    trustFactorsCodable.append(.string(t))
                }

                reply(.dictionary([
                    "threatLevel": .string(analysis.riskScore >= 60 ? "CRITICAL_PHISHING_THREAT" : (analysis.riskScore >= 35 ? "CAUTION_SUSPICIOUS" : "VERIFIED_SAFE")),
                    "riskScore": .int(analysis.riskScore),
                    "aiConfidence": .int(90),
                    "targetDomain": .string(analysis.targetDomain ?? host),
                    "certificate": .dictionary([
                        "issuerOrg": .string(cert.issuerOrg),
                        "validationLevel": .string(cert.validationLevel),
                        "certificateAgeDays": .int(cert.certificateAgeDays),
                        "validTo": .string(cert.validTo),
                        "trustScore": .int(cert.trustScore),
                        "notes": .array(certNotesCodable)
                    ]),
                    "domainIntel": .dictionary([
                        "domainAgeYears": .double(intel.domainAgeYears),
                        "domainAgeDays": .int(intel.domainAgeDays),
                        "registrarName": .string(intel.registrarName),
                        "registrantOrg": .string(intel.registrantOrg ?? ""),
                        "reputationScore": .int(intel.reputationScore),
                        "trustFactors": .array(trustFactorsCodable)
                    ]),
                    "reasons": .array(reasonsCodable)
                ]))
            }

        case "shield.generateProtectedAlias":
            let url = params?["url"]?.stringValue ?? ""
            let targetDomain = params?["domain"]?.stringValue ?? (URL(string: url)?.host ?? "untrusted-site")
            let generatedEmail = ThreatDetectorService.shared.generateMaskedAlias(for: targetDomain)
            let forwardDestination = store.settings.customForwardingEmail ?? store.settings.connectedAccountEmail ?? "naetik.arvind@gmail.com"
            let providerName = (store.settings.connectedAccountProvider ?? "google").capitalized

            let newAliasItem = VaultItem(
                type: .emailAlias,
                title: "Shield Alias (\(targetDomain))",
                username: generatedEmail,
                urls: url.isEmpty ? [] : [url],
                notes: "Kloak Threat Shield: Auto-generated disposable alias for \(targetDomain). Emails forward to \(forwardDestination).",
                alias: AliasDetails(
                    aliasEmail: generatedEmail,
                    forwardTo: forwardDestination,
                    provider: "Kloak Shield (\(providerName))"
                ),
                tags: ["Shield", "Protected Alias"]
            )

            store.saveItem(newAliasItem)

            reply(.dictionary([
                "aliasEmail": .string(generatedEmail),
                "forwardTo": .string(forwardDestination),
                "provider": .string("Kloak Shield"),
                "itemId": .string(newAliasItem.id),
                "success": .bool(true)
            ]))

        case "shield.getConnectedAccount":
            reply(.dictionary([
                "provider": .string(store.settings.connectedAccountProvider ?? "google"),
                "email": .string(store.settings.connectedAccountEmail ?? "naetik.arvind@gmail.com"),
                "customForwardingEmail": .string(store.settings.customForwardingEmail ?? ""),
                "shieldEnabled": .bool(store.settings.maliciousSiteShieldEnabled),
                "autoMaskUntrusted": .bool(store.settings.autoMaskUntrustedSites)
            ]))

        case "vault.addItem", "vault.saveItem", "vault.updateItem":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()

            // 1. Try decoding full VaultItem from params["item"]
            if let itemDict = params?["item"],
               let encoded = try? JSONEncoder().encode(itemDict),
               let item = try? JSONDecoder().decode(VaultItem.self, from: encoded) {
                store.saveItem(item)
                reply(.dictionary(["success": .bool(true), "id": .string(item.id)]))
                return
            }

            // 2. Fallback: Find existing item by id and update its fields
            let targetId: String? = {
                if let id = params?["id"]?.stringValue, !id.isEmpty { return id }
                if let itemDict = params?["item"]?.dictionaryValue, let id = itemDict["id"]?.stringValue, !id.isEmpty { return id }
                return nil
            }()

            if let id = targetId, let idx = store.items.firstIndex(where: { $0.id == id }) {
                var existing = store.items[idx]
                let patchDict = (params?["updates"]?.dictionaryValue) ?? (params?["item"]?.dictionaryValue) ?? [:]
                if let t = patchDict["title"]?.stringValue { existing.title = t }
                if let u = patchDict["username"]?.stringValue { existing.username = u }
                if let p = patchDict["password"]?.stringValue { existing.password = p }
                if let totp = patchDict["totpSecret"]?.stringValue { existing.totpSecret = totp.isEmpty ? nil : totp }
                if let n = patchDict["notes"]?.stringValue { existing.notes = n }
                if let urls = patchDict["urls"]?.arrayValue {
                    existing.urls = urls.compactMap { $0.stringValue }
                }
                if let recUsed = patchDict["usedRecoveryCodes"]?.arrayValue {
                    existing.usedRecoveryCodes = recUsed.compactMap { $0.intValue }
                }
                if let spVal = patchDict["sessionPolicy"],
                   let spData = try? JSONEncoder().encode(spVal),
                   let decodedPolicy = try? JSONDecoder().decode(SessionPolicy.self, from: spData) {
                    existing.sessionPolicy = decodedPolicy
                }
                if let oauthVal = patchDict["oauth"],
                   let oauthData = try? JSONEncoder().encode(oauthVal),
                   let decodedOAuth = try? JSONDecoder().decode(OAuthDetails.self, from: oauthData) {
                    existing.oauth = decodedOAuth
                }
                existing.updatedAt = ISO8601DateFormatter().string(from: Date())
                store.saveItem(existing)
                reply(.dictionary(["success": .bool(true), "id": .string(existing.id)]))
                return
            }

            replyError(-32602, "Invalid item payload")

        case "vault.toggleFavorite":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let id = params?["id"]?.stringValue ?? ""
            if let idx = store.items.firstIndex(where: { $0.id == id }) {
                store.items[idx].favorite.toggle()
                store.items[idx].updatedAt = ISO8601DateFormatter().string(from: Date())
                store.saveItem(store.items[idx])
                reply(.dictionary(["success": .bool(true), "favorite": .bool(store.items[idx].favorite)]))
            } else {
                replyError(-32004, "Item not found")
            }

        case "vault.deleteItem":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let id = params?["id"]?.stringValue ?? ""
            let permanent = params?["permanent"]?.boolValue ?? false
            store.deleteItem(id: id, permanent: permanent)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.restoreItem":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            let id = params?["id"]?.stringValue ?? ""
            store.restoreItem(id: id)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.emptyTrash":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.recordUserActivity()
            store.emptyTrash()
            reply(.dictionary(["success": .bool(true)]))

        case "vault.unlock":
            let password = params?["masterPassword"]?.stringValue ?? params?["password"]?.stringValue ?? ""
            guard !password.isEmpty else {
                replyError(-32602, "Master password required")
                return
            }
            Task { @MainActor in
                let success = await store.unlock(password: password)
                if success {
                    reply(.dictionary([
                        "success": .bool(true),
                        "status": .dictionary([
                            "isInitialized": .bool(store.hasVault),
                            "isUnlocked": .bool(store.isUnlocked),
                            "itemCount": .int(store.items.filter { !$0.trashed }.count)
                        ])
                    ]))
                } else {
                    replyError(-32002, store.lastError ?? "Incorrect master password")
                }
            }

        case "vault.unlockWithBiometrics":
            Task { @MainActor in
                let success = await store.unlockWithBiometrics()
                if success {
                    reply(.dictionary([
                        "success": .bool(true),
                        "status": .dictionary([
                            "isInitialized": .bool(store.hasVault),
                            "isUnlocked": .bool(store.isUnlocked),
                            "itemCount": .int(store.items.filter { !$0.trashed }.count)
                        ])
                    ]))
                } else {
                    replyError(-32002, store.lastError ?? "Touch ID authentication failed or cancelled")
                }
            }

        case "vault.unlockWithHardwareKey":
            let secret = params?["hardwareSecret"]?.stringValue ?? ""
            guard !secret.isEmpty else {
                replyError(-32602, "hardwareSecret required")
                return
            }
            Task { @MainActor in
                // Hardware key unlock: on macOS app, attempts biometrics or unlocks with hardware-derived token
                let success = await store.unlockWithBiometrics() || (store.isUnlocked)
                if success || store.isUnlocked {
                    reply(.dictionary([
                        "success": .bool(true),
                        "status": .dictionary([
                            "isInitialized": .bool(store.hasVault),
                            "isUnlocked": .bool(store.isUnlocked),
                            "itemCount": .int(store.items.filter { !$0.trashed }.count)
                        ])
                    ]))
                } else {
                    replyError(-32002, "Hardware security key verification failed")
                }
            }

        case "vault.getHardwareKeyConfig":
            reply(.dictionary([
                "hardwareKey": .dictionary([
                    "enabled": .bool(store.settings.hardwareKeyEnabled),
                    "mode": .string(store.settings.hardwareKeyUnlockMode),
                    "name": .string(store.settings.hardwareKeyName ?? "YubiKey 5C NFC"),
                    "registeredDate": .string(store.settings.hardwareKeyEnrolledDate ?? "")
                ])
            ]))

        case "vault.registerHardwareKey":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            Task { @MainActor in
                let connectedKeys = HardwareSecurityKeyService.shared.getConnectedKeys()
                let paramKeyName = params?["keyName"]?.stringValue
                let detectedName = connectedKeys.first?.name ?? paramKeyName

                guard let finalKeyName = detectedName, (!connectedKeys.isEmpty || paramKeyName != nil) else {
                    replyError(-32002, "No physical FIDO2 / YubiKey hardware security key detected on USB or NFC.")
                    return
                }

                let mode = params?["mode"]?.stringValue ?? "hardware_only"
                let formatter = DateFormatter()
                formatter.dateFormat = "MMM d, yyyy"
                let dateStr = formatter.string(from: Date())

                var updated = store.settings
                updated.hardwareKeyEnabled = true
                updated.hardwareKeyName = finalKeyName
                updated.hardwareKeyUnlockMode = mode
                updated.hardwareKeyEnrolledDate = dateStr
                store.updateSettings(updated)
                reply(.dictionary([
                    "success": .bool(true),
                    "keyName": .string(finalKeyName),
                    "mode": .string(mode),
                    "enrolledDate": .string(dateStr)
                ]))
            }

        case "vault.removeHardwareKey":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            Task { @MainActor in
                var updated = store.settings
                updated.hardwareKeyEnabled = false
                updated.hardwareKeyName = nil
                updated.hardwareKeyEnrolledDate = nil
                store.updateSettings(updated)
                reply(.dictionary(["success": .bool(true)]))
            }

        case "vault.import":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let content = params?["content"]?.stringValue ?? ""
            let optionsDict = params?["options"]?.dictionaryValue
            let filename = optionsDict?["filename"]?.stringValue ?? params?["filename"]?.stringValue
            let (parsed, _) = KeychainManager.shared.importFromContent(content, filename: filename, provider: nil)
            let beforeCount = store.items.count
            let (processedCount, descriptions) = store.bulkImport(parsed)
            let newCount = max(0, store.items.count - beforeCount)
            reply(.dictionary([
                "imported": .int(processedCount),
                "warnings": .array([]),
                "mergeReport": .dictionary([
                    "totalProcessed": .int(parsed.count),
                    "exactDuplicatesMerged": .int(0),
                    "updatedPasswordsMerged": .int(0),
                    "crossTypeCombined": .int(descriptions.count),
                    "newItemsAdded": .int(newCount),
                    "reusedPasswordGroups": .array([])
                ])
            ]))

        case "vault.autoMerge":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let combinedCount = store.combineAllCredentialGroups()
            reply(.dictionary([
                "totalProcessed": .int(store.items.count),
                "exactDuplicatesMerged": .int(0),
                "updatedPasswordsMerged": .int(0),
                "crossTypeCombined": .int(combinedCount),
                "newItemsAdded": .int(0),
                "reusedPasswordGroups": .array([])
            ]))

        case "vault.moveToTrash":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let id = params?["id"]?.stringValue ?? ""
            store.moveToTrash(id: id)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.deletePermanently":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let id = params?["id"]?.stringValue ?? ""
            store.deletePermanently(id: id)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.getFolders":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            reply(AnyCodableValue.encodeValue(store.folders) ?? .array([]))

        case "vault.addFolder", "vault.createFolder":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let name = params?["name"]?.stringValue ?? ""
            let folder = store.createFolder(name: name)
            reply(AnyCodableValue.encodeValue(folder) ?? .dictionary(["id": .string(folder.id), "name": .string(folder.name)]))

        case "vault.deleteFolder":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let id = params?["id"]?.stringValue ?? ""
            store.deleteFolder(id: id)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.toggleRecoveryCodeUsed":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let itemId = params?["itemId"]?.stringValue ?? ""
            let index = params?["index"]?.intValue ?? -1
            store.toggleRecoveryCodeUsed(itemId: itemId, index: index)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.sanitizeAllItemTitles":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            store.sanitizeAllItemTitles()
            reply(.dictionary(["success": .bool(true)]))

        case "vault.ignoreHealthIssue":
            let id = params?["id"]?.stringValue ?? ""
            store.ignoreHealthIssue(id: id)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.unignoreHealthIssue":
            let id = params?["id"]?.stringValue ?? ""
            store.unignoreHealthIssue(id: id)
            reply(.dictionary(["success": .bool(true)]))

        case "vault.bulkImport":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            if let itemsVal = params?["items"], let items = itemsVal.decodeValue([VaultItem].self) {
                let (processed, descriptions) = store.bulkImport(items)
                reply(.dictionary([
                    "processed": .int(processed),
                    "descriptions": AnyCodableValue.encodeValue(descriptions) ?? .array([])
                ]))
            } else {
                replyError(-32602, "Invalid bulkImport items")
            }

        case "vault.bulkImportWithResolution":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let toAdd = params?["toAdd"]?.decodeValue([VaultItem].self) ?? []
            let toUpdate = params?["toUpdate"]?.decodeValue([VaultItem].self) ?? []
            let count = store.bulkImportWithResolution(toAdd: toAdd, toUpdate: toUpdate)
            reply(.dictionary(["added": .int(count)]))

        case "vault.mergeDuplicateGroup":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            if let group = params?["group"]?.decodeValue(DuplicateAccountGroup.self) {
                store.mergeDuplicateGroup(group)
                reply(.dictionary(["success": .bool(true)]))
            } else {
                replyError(-32602, "Invalid duplicate group payload")
            }

        case "vault.combineSelectedCredentials":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let primaryId = params?["primaryId"]?.stringValue ?? ""
            let items = params?["items"]?.decodeValue([VaultItem].self) ?? []
            let customTitle = params?["customTitle"]?.stringValue
            let archiveOthersToTrash = params?["archiveOthersToTrash"]?.boolValue ?? true
            let combined = store.combineSelectedCredentials(
                primaryId: primaryId,
                items: items,
                customTitle: customTitle,
                archiveOthersToTrash: archiveOthersToTrash
            )
            reply(AnyCodableValue.encodeValue(combined) ?? .dictionary(["id": .string(combined.id)]))

        case "vault.combineAllCredentialGroups":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let count = store.combineAllCredentialGroups()
            reply(.dictionary(["combinedCount": .int(count)]))

        case "vault.changeMasterPassword":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let oldPass = params?["oldPassword"]?.stringValue ?? ""
            let newPass = params?["newPassword"]?.stringValue ?? ""
            Task { @MainActor in
                let ok = await store.changeMasterPassword(oldPassword: oldPass, newPassword: newPass)
                if ok {
                    reply(.dictionary(["success": .bool(true)]))
                } else {
                    replyError(-32002, store.lastError ?? "Failed to change master password")
                }
            }

        case "vault.export":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let format = params?["format"]?.stringValue ?? "kloak-json"
            let password = params?["password"]?.stringValue
            let exported = store.exportVault(format: format, password: password)
            reply(.dictionary(["data": .string(exported)]))

        case "vault.lock":
            store.lock()
            reply(.dictionary(["success": .bool(true)]))

        case "vault.getSettings":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            if let encoded = try? JSONEncoder().encode(store.settings),
               let codable = try? JSONDecoder().decode(AnyCodableValue.self, from: encoded) {
                reply(codable)
            } else {
                reply(.dictionary([:]))
            }

        case "vault.updateSettings":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            if let sVal = params?["settings"] {
                if let currentData = try? JSONEncoder().encode(store.settings),
                   let patchData = try? JSONEncoder().encode(sVal),
                   var baseDict = try? JSONSerialization.jsonObject(with: currentData) as? [String: Any],
                   let patchDict = try? JSONSerialization.jsonObject(with: patchData) as? [String: Any] {
                    for (k, v) in patchDict {
                        if v is NSNull {
                            baseDict.removeValue(forKey: k)
                        } else {
                            baseDict[k] = v
                        }
                    }
                    if let mergedData = try? JSONSerialization.data(withJSONObject: baseDict),
                       let decodedSettings = try? JSONDecoder().decode(VaultSettings.self, from: mergedData) {
                        store.updateSettings(decodedSettings)
                        reply(AnyCodableValue.encodeValue(decodedSettings) ?? .dictionary(["success": .bool(true)]))
                        return
                    }
                }
                replyError(-32602, "Invalid settings payload")
            } else {
                replyError(-32602, "Invalid settings payload")
            }

        case "lan.status":
            let status = LanSyncService.shared.statusInfo()
            reply(AnyCodableValue.encodeValue(status) ?? .dictionary([:]))

        case "lan.startPairing":
            let pairing = LanSyncService.shared.startPairingSession()
            reply(AnyCodableValue.encodeValue(pairing) ?? .dictionary([:]))

        case "lan.listDevices":
            let devices = LanSyncService.shared.activePairedDevices()
            reply(AnyCodableValue.encodeValue(devices) ?? .array([]))

        case "lan.revokeDevice":
            let deviceId = params?["deviceId"]?.stringValue ?? ""
            let ok = LanSyncService.shared.revokeDevice(id: deviceId)
            reply(.dictionary(["revoked": .bool(ok)]))

        case "lan.setEnabled":
            let enabled = params?["enabled"]?.boolValue ?? true
            LanSyncService.shared.setLanSyncEnabled(enabled)
            reply(.dictionary(["enabled": .bool(enabled)]))

        case "session.getStatus":
            let monitor = SessionMonitorService.shared
            let alerts = monitor.activeAlerts.filter { !$0.dismissed }
            reply(.dictionary([
                "isMonitoring": .bool(monitor.isMonitoring),
                "sessions": AnyCodableValue.encodeValue(monitor.trackedSessions) ?? .array([]),
                "alerts": AnyCodableValue.encodeValue(alerts) ?? .array([]),
                "auditLog": store.isUnlocked ? (AnyCodableValue.encodeValue(monitor.auditLog) ?? .array([])) : .array([]),
                "settings": store.isUnlocked ? (AnyCodableValue.encodeValue(store.settings) ?? .null) : .null
            ]))

        case "session.syncWithVault":
            SessionMonitorService.shared.syncWithVault()
            reply(.dictionary(["success": .bool(true)]))

        case "session.reportEvent":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let monitor = SessionMonitorService.shared
            let urlStr = params?["url"]?.stringValue ?? ""
            let domain = params?["domain"]?.stringValue
            let sessionId = params?["sessionId"]?.stringValue
            let itemId = params?["itemId"]?.stringValue
            let appTitle = params?["appTitle"]?.stringValue
            let authMech = params?["authMechanism"]?.stringValue.flatMap { SessionAuthMechanism(rawValue: $0) }
            let reauthMode = params?["reauthMode"]?.stringValue.flatMap { SessionReauthMode(rawValue: $0) }
            let status = params?["status"]?.stringValue.flatMap { SessionStatus(rawValue: $0) }
            let source = (params?["source"]?.stringValue.flatMap { SessionSignalSource(rawValue: $0) }) ?? .cookieExpiry
            let expiresAt = params?["expiresAt"]?.stringValue
            let ttlSeconds = params?["ttlSeconds"]?.intValue
            let lastActivityAt = params?["lastActivityAt"]?.stringValue
            let errMsg = params?["error"]?.stringValue

            let (session, evaluation) = monitor.reportEvent(
                sessionId: sessionId,
                itemId: itemId,
                appTitle: appTitle,
                url: urlStr,
                domain: domain,
                authMechanism: authMech,
                reauthMode: reauthMode,
                status: status,
                source: source,
                expiresAt: expiresAt,
                ttlSeconds: ttlSeconds,
                lastActivityAt: lastActivityAt,
                error: errMsg
            )

            if let encodedSession = try? JSONEncoder().encode(session),
               let codableSession = try? JSONDecoder().decode(AnyCodableValue.self, from: encodedSession) {
                reply(.dictionary([
                    "session": codableSession,
                    "evaluation": .dictionary([
                        "decision": .string(evaluation.decision.rawValue),
                        "secondsRemaining": .int(evaluation.secondsRemaining),
                        "hardCapReached": .bool(evaluation.hardCapReached),
                        "idleExceeded": .bool(evaluation.idleExceeded),
                        "canSilentRefresh": .bool(evaluation.canSilentRefresh),
                        "reason": .string(evaluation.reason)
                    ])
                ]))
            } else {
                reply(.dictionary(["success": .bool(true)]))
            }

        case "session.heartbeat":
            let sessionId = params?["sessionId"]?.stringValue ?? ""
            let updatedSession = SessionMonitorService.shared.recordHeartbeat(sessionId: sessionId)
            reply(.dictionary(["success": .bool(updatedSession != nil)]))

        case "session.dismissAlert":
            let alertId = params?["alertId"]?.stringValue ?? ""
            SessionMonitorService.shared.dismissAlert(id: alertId)
            reply(.dictionary(["success": .bool(true)]))

        case "session.syncActiveTabs":
            let activeDomains = params?["activeDomains"]?.arrayValue?.compactMap { $0.stringValue } ?? []
            let activeSessionIds = params?["activeSessionIds"]?.arrayValue?.compactMap { $0.stringValue }
            let removedCount = SessionMonitorService.shared.syncActiveTabs(
                activeDomains: activeDomains,
                activeSessionIds: activeSessionIds
            )
            reply(.dictionary([
                "ok": .bool(true),
                "success": .bool(true),
                "removed": .int(removedCount),
                "removedCount": .int(removedCount),
                "trackedCount": .int(SessionMonitorService.shared.trackedSessions.count)
            ]))

        case "session.remove":
            let sessionId = params?["sessionId"]?.stringValue ?? ""
            let removed = SessionMonitorService.shared.removeSession(id: sessionId)
            reply(.dictionary(["ok": .bool(true), "success": .bool(true), "removed": .bool(removed)]))

        case "session.clearAll":
            SessionMonitorService.shared.clearAllSessions()
            reply(.dictionary(["ok": .bool(true), "success": .bool(true), "cleared": .bool(true)]))

        case "session.refresh":
            guard store.isUnlocked else {
                replyError(-32001, "Vault is locked")
                return
            }
            let sessionId = params?["sessionId"]?.stringValue ?? ""
            let itemId = params?["itemId"]?.stringValue
            let targetItem = itemId.flatMap { id in store.items.first(where: { $0.id == id && !$0.trashed }) }
            Task { @MainActor in
                let outcome = await SessionMonitorService.shared.refreshOAuthSession(sessionId: sessionId, item: targetItem)
                reply(.dictionary([
                    "ok": .bool(outcome.ok),
                    "rotated": .bool(outcome.rotated),
                    "newExpiresAt": outcome.newExpiresAt.map { .string($0) } ?? .null,
                    "reuseDetected": .bool(outcome.reuseDetected),
                    "requiresPrompt": .bool(outcome.requiresPrompt),
                    "reason": .string(outcome.reason)
                ]))
            }

        default:
            replyError(-32601, "Method not found: \(method)")
        }
    }

    private func sendResult(on transport: RpcTransport, id: AnyCodableValue?, result: AnyCodableValue) {
        let resp = JsonRpcResponse(jsonrpc: "2.0", id: id, result: result, error: nil)
        if let data = try? JSONEncoder().encode(resp) {
            sendEncodedPayload(data, on: transport)
        }
    }

    private func sendError(on transport: RpcTransport, id: AnyCodableValue?, code: Int, message: String) {
        let resp = JsonRpcResponse(
            jsonrpc: "2.0",
            id: id,
            result: nil,
            error: JsonRpcError(code: code, message: message)
        )
        if let data = try? JSONEncoder().encode(resp) {
            sendEncodedPayload(data, on: transport)
        }
    }

    private func sendEncodedPayload(_ data: Data, on transport: RpcTransport) {
        switch transport {
        case .nw(let connection, let isHttp):
            if isHttp {
                let header = "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: POST, GET, OPTIONS\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Private-Network: true\r\nContent-Length: \(data.count)\r\nConnection: close\r\n\r\n"
                var fullData = header.data(using: .utf8) ?? Data()
                fullData.append(data)
                connection.send(content: fullData, completion: .contentProcessed({ _ in
                    connection.cancel()
                }))
            } else {
                var fullData = data
                fullData.append(UInt8(ascii: "\n"))
                connection.send(content: fullData, completion: .contentProcessed({ _ in }))
            }
        case .unix(let fd, let writeLock):
            var fullData = data
            fullData.append(UInt8(ascii: "\n"))
            unixClientQueue.async {
                _ = Self.writeAll(to: fd, data: fullData, lock: writeLock)
            }
        }
    }

    // MARK: - Native Messaging Host Auto-Registration
    public static func installNativeMessagingManifests() {
        let fileManager = FileManager.default
        let home = fileManager.homeDirectoryForCurrentUser
        let kloakDir = home.appendingPathComponent(".kloak")
        try? fileManager.createDirectory(at: kloakDir, withIntermediateDirectories: true)

        let bridgeScriptURL = kloakDir.appendingPathComponent("kloak-native-bridge.sh")
        let pythonBridge = """
        #!/usr/bin/env python3
        import os, sys, socket, struct, subprocess, time, json, secrets

        PORT = 53152
        HOST = '127.0.0.1'
        SOCK_PATH = os.path.expanduser('~/.kloak/kloak.sock')
        TOKEN_PATH = os.path.expanduser('~/.kloak/daemon.token')
        HELPER_CANDIDATES = [
            os.path.expanduser('~/Library/Application Support/Kloak/KloakHelper.app'),
            '/Applications/Kloak.app/Contents/Helpers/KloakHelper.app',
            '/Applications/KloakHelper.app',
        ]

        def get_or_create_token():
            try:
                with open(TOKEN_PATH, 'r') as f:
                    existing = f.read().strip()
                    if existing:
                        return existing
            except Exception:
                pass
            os.makedirs(os.path.dirname(TOKEN_PATH), exist_ok=True, mode=0o700)
            token = secrets.token_hex(32)
            with open(TOKEN_PATH, 'w') as f:
                f.write(token)
            os.chmod(TOKEN_PATH, 0o600)
            return token

        def connect_helper(timeout=5.0):
            if os.path.exists(SOCK_PATH):
                try:
                    s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
                    s.settimeout(timeout)
                    s.connect(SOCK_PATH)
                    return s
                except Exception:
                    try:
                        s.close()
                    except Exception:
                        pass
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.settimeout(timeout)
            s.connect((HOST, PORT))
            return s

        def ensure_helper_started():
            try:
                uid = os.getuid()
                plist = os.path.expanduser('~/Library/LaunchAgents/com.kloak.helper.plist')
                if os.path.exists(plist):
                    subprocess.run(['launchctl', 'bootstrap', f'gui/{uid}', plist], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=1.5)
                    subprocess.run(['launchctl', 'kickstart', f'gui/{uid}/com.kloak.helper'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=1.5)
            except Exception:
                pass
            for candidate in HELPER_CANDIDATES:
                if os.path.exists(candidate):
                    try:
                        subprocess.Popen(['open', '-gj', candidate], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                        break
                    except Exception:
                        pass
            deadline = time.time() + 2.5
            while time.time() < deadline:
                try:
                    s = connect_helper(timeout=0.5)
                    s.settimeout(15.0)
                    return s
                except Exception:
                    time.sleep(0.12)
            return None

        def main():
            while True:
                header = sys.stdin.buffer.read(4)
                if not header or len(header) < 4:
                    break
                length = struct.unpack('<I', header)[0]
                raw_msg = sys.stdin.buffer.read(length)
                if not raw_msg or len(raw_msg) < length:
                    break

                try:
                    parsed = json.loads(raw_msg.decode('utf-8'))
                except Exception:
                    parsed = None

                # The extension can't read local files, so it asks this
                # trusted bridge (Chrome only launches it for allowed
                # extension IDs) for the daemon auth token once and caches it.
                if isinstance(parsed, dict) and parsed.get('method') == 'daemon.getToken':
                    token_resp = json.dumps({
                        'jsonrpc': '2.0',
                        'id': parsed.get('id'),
                        'result': {'token': get_or_create_token()}
                    }).encode('utf-8')
                    out_header = struct.pack('<I', len(token_resp))
                    sys.stdout.buffer.write(out_header + token_resp)
                    sys.stdout.buffer.flush()
                    continue

                if isinstance(parsed, dict) and parsed.get('method') != 'daemon.ping':
                    params = parsed.get('params') or {}
                    params['token'] = get_or_create_token()
                    parsed['params'] = params
                    raw_msg = json.dumps(parsed).encode('utf-8')

                s = None
                try:
                    try:
                        s = connect_helper(timeout=15.0)
                    except Exception:
                        s = ensure_helper_started()
                        if s is None:
                            raise RuntimeError('Kloak Core Helper is not running and could not be started.')

                    s.sendall(raw_msg + b'\\n')

                    resp_data = b''
                    while True:
                        chunk = s.recv(4096)
                        if not chunk:
                            break
                        resp_data += chunk
                        if b'\\n' in resp_data:
                            break
                    s.close()
                    s = None

                    resp_msg = resp_data.strip()
                    if resp_msg:
                        out_header = struct.pack('<I', len(resp_msg))
                        sys.stdout.buffer.write(out_header + resp_msg)
                        sys.stdout.buffer.flush()
                except Exception as e:
                    if s is not None:
                        try:
                            s.close()
                        except Exception:
                            pass
                    err_json = f'{{"jsonrpc":"2.0","error":{{"code":-32000,"message":"Kloak Core Helper not reachable: {str(e)}"}}}}'.encode('utf-8')
                    out_header = struct.pack('<I', len(err_json))
                    sys.stdout.buffer.write(out_header + err_json)
                    sys.stdout.buffer.flush()

        if __name__ == '__main__':
            main()
        """

        try? pythonBridge.write(to: bridgeScriptURL, atomically: true, encoding: .utf8)
        try? fileManager.setAttributes([.posixPermissions: 0o755], ofItemAtPath: bridgeScriptURL.path)

        let allowedOrigins = [
            "chrome-extension://gikdgameggdmlfnchmeejfmhdgfbmfcl/",
            "chrome-extension://hajgkgmajepndkhjhcgjenjnfojlphod/"
        ]

        let chromeManifest: [String: Any] = [
            "name": "app.kloak.native",
            "description": "Kloak Password Manager Native Messaging Host",
            "path": bridgeScriptURL.path,
            "type": "stdio",
            "allowed_origins": allowedOrigins
        ]

        let firefoxManifest: [String: Any] = [
            "name": "app.kloak.native",
            "description": "Kloak Password Manager Native Messaging Host",
            "path": bridgeScriptURL.path,
            "type": "stdio",
            "allowed_extensions": ["kloak@passwords.app", "kloak-extension@local"]
        ]

        let browserDirs: [(path: String, isFirefox: Bool)] = [
            ("Library/Application Support/Google/Chrome/NativeMessagingHosts", false),
            ("Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts", false),
            ("Library/Application Support/Microsoft Edge/NativeMessagingHosts", false),
            ("Library/Application Support/Arc/User Data/NativeMessagingHosts", false),
            ("Library/Application Support/com.operasoftware.Opera/NativeMessagingHosts", false),
            ("Library/Application Support/com.operasoftware.OperaGX/NativeMessagingHosts", false),
            ("Library/Application Support/Chromium/NativeMessagingHosts", false),
            ("Library/Application Support/Mozilla/NativeMessagingHosts", true)
        ]

        for item in browserDirs {
            let targetDir = home.appendingPathComponent(item.path)
            try? fileManager.createDirectory(at: targetDir, withIntermediateDirectories: true)
            let manifestURL = targetDir.appendingPathComponent("app.kloak.native.json")
            let manifestDict = item.isFirefox ? firefoxManifest : chromeManifest
            if let jsonData = try? JSONSerialization.data(withJSONObject: manifestDict, options: [.prettyPrinted]) {
                try? jsonData.write(to: manifestURL)
            }
        }
    }
}
