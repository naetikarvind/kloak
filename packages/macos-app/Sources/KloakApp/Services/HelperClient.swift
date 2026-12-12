import Foundation
import Darwin

public struct HelperRpcError: Error, LocalizedError, Sendable {
    public let code: Int
    public let message: String

    public var errorDescription: String? { message }
}

public final class HelperClient: @unchecked Sendable {
    public static let shared = HelperClient()

    private let rpcQueue = DispatchQueue(label: "com.kloak.helper.rpc", qos: .userInitiated, attributes: .concurrent)
    private let subscriptionQueue = DispatchQueue(label: "com.kloak.helper.subscription", qos: .utility)
    private let stateLock = NSLock()
    private var nextRequestId: Int = 100
    private var isSubscribing: Bool = false
    private var subscriptionFD: Int32 = -1

    private init() {
        Darwin.signal(SIGPIPE, SIG_IGN)
    }

    private func nextId() -> Int {
        stateLock.lock()
        defer { stateLock.unlock() }
        nextRequestId += 1
        return nextRequestId
    }

    /// Attaches the shared-secret daemon auth token to every call except
    /// daemon.ping. The GUI app and Helper run on the same machine, so the
    /// token file (shared with IPCServer) is directly readable here.
    private static func withToken(method: String, params: [String: AnyCodableValue]?) -> [String: AnyCodableValue]? {
        if method == "daemon.ping" { return params }
        var p = params ?? [:]
        p["token"] = .string(IPCServer.getOrCreateToken())
        return p
    }

    public static func pingSync(timeoutSeconds: TimeInterval = 0.5) -> (reachable: Bool, pid: Int32?, version: String?) {
        let res = shared.callSync(method: "daemon.ping", timeoutSeconds: timeoutSeconds)
        switch res {
        case .success(let val):
            let dict = val.dictionaryValue ?? [:]
            let ok = (dict["pong"]?.boolValue ?? false) || (dict["status"]?.stringValue == "ok")
            let pid = dict["pid"]?.intValue.map { Int32($0) }
            let version = dict["version"]?.stringValue
            return (ok, pid, version)
        case .failure:
            return (false, nil, nil)
        }
    }

    public func callSync(
        method: String,
        params: [String: AnyCodableValue]? = nil,
        timeoutSeconds: TimeInterval = 5.0
    ) -> Result<AnyCodableValue, HelperRpcError> {
        let reqId = nextId()
        let req = JsonRpcRequest(jsonrpc: "2.0", id: .int(reqId), method: method, params: Self.withToken(method: method, params: params))
        guard var payload = try? JSONEncoder().encode(req) else {
            return .failure(HelperRpcError(code: -32700, message: "Failed to encode RPC request"))
        }
        payload.append(UInt8(ascii: "\n"))

        guard let fd = connectSocket(timeoutSeconds: timeoutSeconds) else {
            return .failure(HelperRpcError(code: -32000, message: "Kloak Core Helper is not reachable"))
        }
        defer { Darwin.close(fd) }

        guard writeAll(fd: fd, data: payload) else {
            return .failure(HelperRpcError(code: -32000, message: "Failed sending request to Kloak Core Helper"))
        }

        guard let lineData = readSingleLine(fd: fd) else {
            return .failure(HelperRpcError(code: -32000, message: "Timed out waiting for Kloak Core Helper response"))
        }

        do {
            let resp = try JSONDecoder().decode(JsonRpcResponse.self, from: lineData)
            if let err = resp.error {
                return .failure(HelperRpcError(code: err.code, message: err.message))
            }
            return .success(resp.result ?? .null)
        } catch {
            return .failure(HelperRpcError(code: -32700, message: "Invalid JSON-RPC response: \(error.localizedDescription)"))
        }
    }

    public func callAsync(
        method: String,
        params: [String: AnyCodableValue]? = nil,
        timeoutSeconds: TimeInterval = 30.0
    ) async -> Result<AnyCodableValue, HelperRpcError> {
        await withCheckedContinuation { continuation in
            rpcQueue.async {
                let result = self.callSync(method: method, params: params, timeoutSeconds: timeoutSeconds)
                continuation.resume(returning: result)
            }
        }
    }

    public func fetchSnapshotSync(timeoutSeconds: TimeInterval = 4.0) -> HelperVaultSnapshot? {
        guard case .success(let val) = callSync(method: "vault.getSnapshot", timeoutSeconds: timeoutSeconds) else {
            return nil
        }
        return val.decodeValue(HelperVaultSnapshot.self)
    }

    public func fetchSnapshotAsync(timeoutSeconds: TimeInterval = 4.0) async -> HelperVaultSnapshot? {
        guard case .success(let val) = await callAsync(method: "vault.getSnapshot", timeoutSeconds: timeoutSeconds) else {
            return nil
        }
        return val.decodeValue(HelperVaultSnapshot.self)
    }

    public func startSubscription(
        onEvent: @escaping @Sendable (_ type: String, _ params: [String: AnyCodableValue]?) -> Void
    ) {
        stateLock.lock()
        if isSubscribing {
            stateLock.unlock()
            return
        }
        isSubscribing = true
        stateLock.unlock()

        subscriptionQueue.async { [weak self] in
            self?.runSubscriptionLoop(onEvent: onEvent)
        }
    }

    public func stopSubscription() {
        stateLock.lock()
        isSubscribing = false
        let fd = subscriptionFD
        subscriptionFD = -1
        stateLock.unlock()
        if fd >= 0 {
            Darwin.shutdown(fd, SHUT_RDWR)
            Darwin.close(fd)
        }
    }

    private func runSubscriptionLoop(
        onEvent: @escaping @Sendable (_ type: String, _ params: [String: AnyCodableValue]?) -> Void
    ) {
        var backoffUs: useconds_t = 350_000

        while true {
            stateLock.lock()
            let active = isSubscribing
            stateLock.unlock()
            if !active { break }

            // Connect without read timeout so we can wait idle cleanly for server events
            guard let fd = connectSocket(timeoutSeconds: 0) else {
                usleep(backoffUs)
                backoffUs = min(3_000_000, backoffUs * 2)
                continue
            }

            stateLock.lock()
            subscriptionFD = fd
            stateLock.unlock()

            let subReq = JsonRpcRequest(jsonrpc: "2.0", id: .int(nextId()), method: "vault.subscribe", params: Self.withToken(method: "vault.subscribe", params: nil))
            guard var subData = try? JSONEncoder().encode(subReq) else {
                Darwin.close(fd)
                break
            }
            subData.append(UInt8(ascii: "\n"))
            guard writeAll(fd: fd, data: subData) else {
                Darwin.close(fd)
                usleep(backoffUs)
                continue
            }

            backoffUs = 350_000
            onEvent("connected", nil)

            var buffer = Data()
            var chunk = [UInt8](repeating: 0, count: 16384)
            while true {
                let n = Darwin.read(fd, &chunk, chunk.count)
                if n > 0 {
                    buffer.append(contentsOf: chunk[0..<n])
                    while let nl = buffer.firstIndex(of: UInt8(ascii: "\n")) {
                        let lineData = buffer.subdata(in: 0..<nl)
                        buffer.removeSubrange(0...nl)
                        guard !lineData.isEmpty else { continue }
                        if let parsed = try? JSONDecoder().decode(JsonRpcRequest.self, from: lineData),
                           parsed.method == "vault.event" {
                            let evType = parsed.params?["type"]?.stringValue ?? "stateChanged"
                            onEvent(evType, parsed.params)
                        }
                    }
                } else if n < 0 && errno == EINTR {
                    continue
                } else {
                    break
                }
            }

            stateLock.lock()
            if subscriptionFD == fd {
                subscriptionFD = -1
            }
            let stillActive = isSubscribing
            stateLock.unlock()
            Darwin.close(fd)

            if stillActive {
                usleep(backoffUs)
            }
        }
    }

    private func connectSocket(timeoutSeconds: TimeInterval) -> Int32? {
        if let unixFD = connectUnixSocket(path: IPCServer.socketPath, timeoutSeconds: timeoutSeconds) {
            return unixFD
        }
        return connectTcpSocket(host: "127.0.0.1", port: IPCServer.defaultPort, timeoutSeconds: timeoutSeconds)
    }

    private func applySocketOptions(fd: Int32, timeoutSeconds: TimeInterval) {
        var noSigPipe: Int32 = 1
        Darwin.setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &noSigPipe, socklen_t(MemoryLayout<Int32>.size))

        if timeoutSeconds > 0 {
            let secs = Int(timeoutSeconds)
            let usecs = Int32((timeoutSeconds - Double(secs)) * 1_000_000.0)
            var tv = timeval(tv_sec: secs, tv_usec: usecs)
            Darwin.setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, socklen_t(MemoryLayout<timeval>.size))
            Darwin.setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, socklen_t(MemoryLayout<timeval>.size))
        }
    }

    private func connectUnixSocket(path: String, timeoutSeconds: TimeInterval) -> Int32? {
        guard FileManager.default.fileExists(atPath: path) else { return nil }
        let fd = Darwin.socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { return nil }
        applySocketOptions(fd: fd, timeoutSeconds: timeoutSeconds)

        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)
        let bytes = Array(path.utf8)
        let maxLen = MemoryLayout.size(ofValue: addr.sun_path)
        guard bytes.count < maxLen else {
            Darwin.close(fd)
            return nil
        }
        withUnsafeMutablePointer(to: &addr.sun_path) { ptr in
            ptr.withMemoryRebound(to: CChar.self, capacity: maxLen) { cPtr in
                for (i, b) in bytes.enumerated() {
                    cPtr[i] = CChar(bitPattern: b)
                }
                cPtr[bytes.count] = 0
            }
        }

        let res = withUnsafePointer(to: &addr) { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
                Darwin.connect(fd, sockPtr, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        guard res == 0 else {
            Darwin.close(fd)
            return nil
        }
        return fd
    }

    private func connectTcpSocket(host: String, port: UInt16, timeoutSeconds: TimeInterval) -> Int32? {
        let fd = Darwin.socket(AF_INET, SOCK_STREAM, 0)
        guard fd >= 0 else { return nil }
        applySocketOptions(fd: fd, timeoutSeconds: timeoutSeconds)

        var addr = sockaddr_in()
        addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        addr.sin_family = sa_family_t(AF_INET)
        addr.sin_port = port.bigEndian
        _ = Darwin.inet_pton(AF_INET, host, &addr.sin_addr)

        let res = withUnsafePointer(to: &addr) { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
                Darwin.connect(fd, sockPtr, socklen_t(MemoryLayout<sockaddr_in>.size))
            }
        }
        guard res == 0 else {
            Darwin.close(fd)
            return nil
        }
        return fd
    }

    private func writeAll(fd: Int32, data: Data) -> Bool {
        data.withUnsafeBytes { rawBuf -> Bool in
            guard let base = rawBuf.baseAddress else { return true }
            var total = 0
            while total < data.count {
                let n = Darwin.write(fd, base.advanced(by: total), data.count - total)
                if n > 0 {
                    total += n
                } else if n < 0 && errno == EINTR {
                    continue
                } else {
                    return false
                }
            }
            return true
        }
    }

    private func readSingleLine(fd: Int32) -> Data? {
        var buffer = Data()
        var chunk = [UInt8](repeating: 0, count: 65536)
        while true {
            let n = Darwin.read(fd, &chunk, chunk.count)
            if n > 0 {
                buffer.append(contentsOf: chunk[0..<n])
                if let nl = buffer.firstIndex(of: UInt8(ascii: "\n")) {
                    return buffer.subdata(in: 0..<nl)
                }
            } else if n == 0 {
                return buffer.isEmpty ? nil : buffer
            } else {
                if errno == EINTR { continue }
                return nil
            }
        }
    }
}
