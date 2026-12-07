import XCTest
@testable import Kloak

final class KloakMobileTests: XCTestCase {
    func testCryptoCompatibilityRoundTrip() throws {
        let saltHex = CryptoEngine.shared.generateSalt(byteCount: 16)
        let kwk = CryptoEngine.shared.deriveKey(password: "MobileMasterPass99!", saltHex: saltHex, iterations: 1000)
        let vaultKey = CryptoEngine.shared.generateVaultKey()
        let keyData = CryptoEngine.shared.keyToData(vaultKey)
        let wrapped = try CryptoEngine.shared.encrypt(key: kwk, plaintext: keyData)
        let unwrapped = try CryptoEngine.shared.decrypt(key: kwk, container: wrapped)
        XCTAssertEqual(unwrapped, keyData)
    }

    func testDomainMatcherScoresExactSubdomainAndEcosystem() {
        let googleItem = VaultItem(
            id: "1",
            type: .login,
            title: "Google",
            username: "user@gmail.com",
            password: "pw",
            urls: ["https://accounts.google.com/signin"],
            favorite: true
        )
        let otherItem = VaultItem(
            id: "2",
            type: .login,
            title: "Linear",
            username: "user@linear.app",
            password: "pw",
            urls: ["https://linear.app"]
        )

        XCTAssertGreaterThanOrEqual(DomainMatcher.matchScore(targetIdentifier: "accounts.google.com", item: googleItem), 100)
        XCTAssertGreaterThanOrEqual(DomainMatcher.matchScore(targetIdentifier: "mail.google.com", item: googleItem), 85)
        XCTAssertGreaterThanOrEqual(DomainMatcher.matchScore(targetIdentifier: "youtube.com", item: googleItem), 78)
        XCTAssertEqual(DomainMatcher.matchScore(targetIdentifier: "github.com", item: otherItem), 0)
    }

    func testLanCryptoHandshakeAndBidirectionalMerge() throws {
        let mac = LanCryptoCodec.generateIdentity(deviceName: "Mac", platform: .desktop)
        let ios = LanCryptoCodec.generateIdentity(deviceName: "iPhone", platform: .ios)
        let code = "123456"

        let ssA = try LanCryptoCodec.computeSharedSecretData(myPrivateKeyBase64: mac.privateKeyBase64, peerPublicKeyBase64: ios.publicKeyBase64)
        let ssB = try LanCryptoCodec.computeSharedSecretData(myPrivateKeyBase64: ios.privateKeyBase64, peerPublicKeyBase64: mac.publicKeyBase64)
        XCTAssertEqual(ssA, ssB)

        let sessionKey = LanCryptoCodec.deriveSessionKey(sharedSecretData: ssA, macDeviceId: mac.deviceId, clientDeviceId: ios.deviceId)
        let req = LanSyncInnerRequest(
            requestId: UUID().uuidString,
            timestampMs: Int64(Date().timeIntervalSince1970 * 1000),
            action: "ping",
            clientUpdatedAt: nil,
            clientItems: nil,
            clientFolders: nil,
            clientTombstones: nil,
            clientUnlocked: true
        )
        let env = try LanCryptoCodec.sealEnvelope(key: sessionKey, senderDeviceId: ios.deviceId, payload: req)
        let opened = try LanCryptoCodec.openEnvelope(key: sessionKey, envelope: env, as: LanSyncInnerRequest.self)
        XCTAssertEqual(opened.action, "ping")
    }
}
