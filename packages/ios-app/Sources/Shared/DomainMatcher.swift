import Foundation
import AuthenticationServices

public enum DomainMatcher {
    private static let multiPartTLDs: Set<String> = [
        "co.uk", "com.au", "co.jp", "co.nz", "co.za", "com.br", "com.mx",
        "com.ar", "com.sg", "co.in", "net.au", "org.uk", "gov.uk", "edu.au", "ac.uk"
    ]

    private static let ecosystemAliases: [String: Set<String>] = [
        "google": ["google.com", "youtube.com", "gmail.com", "googlemail.com", "android.com", "google.co.in", "google.co.uk"],
        "microsoft": ["microsoft.com", "live.com", "outlook.com", "office.com", "microsoftonline.com", "xbox.com"],
        "apple": ["apple.com", "icloud.com", "me.com"],
        "meta": ["facebook.com", "fb.com", "instagram.com", "threads.net", "whatsapp.com"],
        "twitter": ["twitter.com", "x.com"],
        "amazon": ["amazon.com", "amazon.in", "amazon.co.uk", "aws.amazon.com"]
    ]

    public static func host(from urlString: String) -> String? {
        let trimmed = urlString.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }
        if trimmed.contains("://"), let host = URL(string: trimmed)?.host?.lowercased() {
            return stripPort(host)
        }
        if let host = URL(string: "https://\(trimmed)")?.host?.lowercased() {
            return stripPort(host)
        }
        return stripPort(trimmed.lowercased().split(separator: "/").first.map(String.init) ?? "")
    }

    private static func stripPort(_ host: String) -> String {
        host.split(separator: ":").first.map(String.init) ?? host
    }

    public static func registrableDomain(from urlOrHost: String) -> String? {
        guard let h = host(from: urlOrHost), !h.isEmpty else { return nil }
        let parts = h.split(separator: ".").map(String.init)
        guard parts.count >= 2 else { return h }
        let lastTwo = parts.suffix(2).joined(separator: ".")
        if parts.count >= 3 && multiPartTLDs.contains(lastTwo) {
            return parts.suffix(3).joined(separator: ".")
        }
        return lastTwo
    }

    public static func matchScore(targetIdentifier: String, item: VaultItem) -> Int {
        guard !item.trashed, item.type == .login || item.type == .emailAlias else { return 0 }
        let targetHost = host(from: targetIdentifier) ?? targetIdentifier.lowercased()
        let targetRD = registrableDomain(from: targetHost) ?? targetHost

        var best = 0
        for rawUrl in item.urls {
            guard let itemHost = host(from: rawUrl), !itemHost.isEmpty else { continue }
            if itemHost == targetHost {
                best = max(best, 100)
                continue
            }
            let itemRD = registrableDomain(from: itemHost) ?? itemHost
            if itemRD == targetRD {
                best = max(best, 85)
                continue
            }
            for (_, domains) in ecosystemAliases {
                if domains.contains(itemRD) && domains.contains(targetRD) {
                    best = max(best, 78)
                    break
                }
            }
        }

        if best == 0 && !targetRD.isEmpty {
            let cleanBrand = targetRD.split(separator: ".").first.map(String.init) ?? ""
            if cleanBrand.count >= 3 && item.title.lowercased().contains(cleanBrand) {
                best = 60
            }
        }

        if best > 0 && item.favorite {
            best += 15
        }
        return best
    }

    public static func rankItems(for serviceIdentifiers: [ASCredentialServiceIdentifier], in items: [VaultItem]) -> [(item: VaultItem, score: Int)] {
        let identifiers = serviceIdentifiers.map(\.identifier)
        var results: [(item: VaultItem, score: Int)] = []
        for item in items where !item.trashed && (item.username != nil || item.password != nil) {
            var topScore = 0
            for ident in identifiers {
                topScore = max(topScore, matchScore(targetIdentifier: ident, item: item))
            }
            results.append((item, topScore))
        }
        return results.sorted {
            if $0.score != $1.score { return $0.score > $1.score }
            if $0.item.favorite != $1.item.favorite { return $0.item.favorite && !$1.item.favorite }
            return $0.item.title.localizedCaseInsensitiveCompare($1.item.title) == .orderedAscending
        }
    }

    public static func syncCredentialIdentityStore(items: [VaultItem]) {
        let store = ASCredentialIdentityStore.shared
        store.getState { state in
            guard state.isEnabled else { return }
            var identities: [ASPasswordCredentialIdentity] = []
            for item in items where !item.trashed && item.type == .login {
                guard let user = item.username, !user.isEmpty, !(item.password ?? "").isEmpty else { continue }
                let hosts = Set(item.urls.compactMap { host(from: $0) }.filter { !$0.isEmpty })
                let effectiveHosts = hosts.isEmpty ? [item.title.lowercased().replacingOccurrences(of: " ", with: "") + ".local"] : Array(hosts)
                for h in effectiveHosts {
                    let serviceId = ASCredentialServiceIdentifier(identifier: h, type: .domain)
                    let credId = ASPasswordCredentialIdentity(
                        serviceIdentifier: serviceId,
                        user: user,
                        recordIdentifier: item.id
                    )
                    credId.rank = item.favorite ? 10 : 1
                    identities.append(credId)
                }
            }
            store.replaceCredentialIdentities(identities) { _, err in
                if let err = err {
                    print("[Kloak AutoFill] Failed syncing ASCredentialIdentityStore: \(err)")
                }
            }
        }
    }
}
