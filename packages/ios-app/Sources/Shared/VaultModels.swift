import Foundation

public enum ItemType: String, Codable, CaseIterable, Identifiable, Sendable {
    case login
    case secureNote = "secure_note"
    case card
    case identity
    case emailAlias = "email_alias"
    case authenticator

    public var id: String { rawValue }

    public var displayName: String {
        switch self {
        case .login: return "Login"
        case .secureNote: return "Secure Note"
        case .card: return "Payment Card"
        case .identity: return "Identity"
        case .emailAlias: return "Email Alias"
        case .authenticator: return "2FA"
        }
    }

    public var iconName: String {
        switch self {
        case .login: return "key.fill"
        case .secureNote: return "note.text"
        case .card: return "creditcard.fill"
        case .identity: return "person.text.rectangle.fill"
        case .emailAlias: return "envelope.badge.shield.half.filled.fill"
        case .authenticator: return "lock.shield.fill"
        }
    }
}

// MARK: - OAuth Details (Legacy / Attached to Logins)

public struct OAuthDetails: Codable, Hashable, Sendable {
    public var provider: String
    public var providerDisplayName: String?
    public var accountEmail: String?
    public var clientId: String?
    public var clientSecret: String?
    public var scopes: [String]?
    public var accessToken: String?
    public var refreshToken: String?
    public var expiresAt: String?

    public init(
        provider: String = "Google",
        providerDisplayName: String? = nil,
        accountEmail: String? = nil,
        clientId: String? = nil,
        clientSecret: String? = nil,
        scopes: [String]? = nil,
        accessToken: String? = nil,
        refreshToken: String? = nil,
        expiresAt: String? = nil
    ) {
        self.provider = provider
        self.providerDisplayName = providerDisplayName ?? provider
        self.accountEmail = accountEmail
        self.clientId = clientId
        self.clientSecret = clientSecret
        self.scopes = scopes
        self.accessToken = accessToken
        self.refreshToken = refreshToken
        self.expiresAt = expiresAt
    }
}

// MARK: - Card Details

public struct CardDetails: Codable, Hashable, Sendable {
    public var cardholderName: String?
    public var number: String?
    public var brand: String?      // visa, mastercard, amex, discover, other
    public var expMonth: String?
    public var expYear: String?
    public var cvv: String?
    public var billingAddress: String?

    public init(
        cardholderName: String? = nil,
        number: String? = nil,
        brand: String? = "visa",
        expMonth: String? = nil,
        expYear: String? = nil,
        cvv: String? = nil,
        billingAddress: String? = nil
    ) {
        self.cardholderName = cardholderName
        self.number = number
        self.brand = brand
        self.expMonth = expMonth
        self.expYear = expYear
        self.cvv = cvv
        self.billingAddress = billingAddress
    }
}

// MARK: - Identity Details

public struct IdentityDetails: Codable, Hashable, Sendable {
    public var firstName: String?
    public var lastName: String?
    public var email: String?
    public var phone: String?
    public var address1: String?
    public var city: String?
    public var state: String?
    public var zip: String?
    public var country: String?
    public var dateOfBirth: String?
    public var passportNumber: String?
    public var ssn: String?

    public init(
        firstName: String? = nil,
        lastName: String? = nil,
        email: String? = nil,
        phone: String? = nil,
        address1: String? = nil,
        city: String? = nil,
        state: String? = nil,
        zip: String? = nil,
        country: String? = nil,
        dateOfBirth: String? = nil,
        passportNumber: String? = nil,
        ssn: String? = nil
    ) {
        self.firstName = firstName
        self.lastName = lastName
        self.email = email
        self.phone = phone
        self.address1 = address1
        self.city = city
        self.state = state
        self.zip = zip
        self.country = country
        self.dateOfBirth = dateOfBirth
        self.passportNumber = passportNumber
        self.ssn = ssn
    }

    public var fullName: String? {
        let parts = [firstName, lastName].compactMap { $0?.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        return parts.isEmpty ? nil : parts.joined(separator: " ")
    }

    public var fullAddress: String? {
        let parts = [address1, city, state, zip, country].compactMap { $0?.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        return parts.isEmpty ? nil : parts.joined(separator: ", ")
    }
}

// MARK: - Email Alias Details

public struct AliasDetails: Codable, Hashable, Sendable {
    public var aliasEmail: String?
    public var forwardTo: String?
    public var provider: String?   // DuckDuckGo, SimpleLogin, Firefox Relay, iCloud, Custom

    public init(
        aliasEmail: String? = nil,
        forwardTo: String? = nil,
        provider: String? = nil
    ) {
        self.aliasEmail = aliasEmail
        self.forwardTo = forwardTo
        self.provider = provider
    }
}

// MARK: - Authenticator Details

public struct AuthenticatorDetails: Codable, Hashable, Sendable {
    public var issuer: String?
    public var algorithm: String?  // TOTP, HOTP
    public var digits: Int?        // 6 or 8
    public var period: Int?        // 30 or 60

    public init(
        issuer: String? = nil,
        algorithm: String? = "TOTP",
        digits: Int? = 6,
        period: Int? = 30
    ) {
        self.issuer = issuer
        self.algorithm = algorithm
        self.digits = digits
        self.period = period
    }
}

// MARK: - Custom Field

public struct CustomField: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var name: String
    public var value: String
    public var type: String // text, hidden, boolean, url

    public init(id: String = UUID().uuidString, name: String, value: String, type: String = "text") {
        self.id = id
        self.name = name
        self.value = value
        self.type = type
    }
}

// MARK: - Session Expiration & Auto-Reauth Policy Models

public enum SessionReauthMode: String, Codable, CaseIterable, Identifiable, Sendable {
    case notifyOnly = "notify_only"
    case autoOAuthRefresh = "auto_oauth_refresh"
    case assistedReauth = "assisted_reauth"

    public var id: String { rawValue }

    public var displayName: String {
        switch self {
        case .notifyOnly: return "Notify & Prompt Login"
        case .autoOAuthRefresh: return "Auto OAuth Token Refresh"
        case .assistedReauth: return "1-Click Guided Re-Auth"
        }
    }

    public var shortLabel: String {
        switch self {
        case .notifyOnly: return "Notify Only"
        case .autoOAuthRefresh: return "Auto OAuth Refresh"
        case .assistedReauth: return "1-Click Re-Auth"
        }
    }

    public var description: String {
        switch self {
        case .notifyOnly:
            return "Warns before expiration and notifies you to re-authenticate interactively when the session ends."
        case .autoOAuthRefresh:
            return "Silently rotates OAuth refresh tokens while respecting idle and max-lifetime caps; fails closed to prompt on MFA or revocation."
        case .assistedReauth:
            return "Preserves page drafts, alerts on expiry, and launches Kloak's 1-click sign-in assist on the login screen."
        }
    }
}

public enum SessionAuthMechanism: String, Codable, CaseIterable, Identifiable, Sendable {
    case passwordMFA = "password_mfa"
    case oauth2OIDC = "oauth2_oidc"
    case ssoPassive = "sso_passive"
    case cookieTimer = "cookie_timer"

    public var id: String { rawValue }

    public var displayName: String {
        switch self {
        case .passwordMFA: return "Password + MFA"
        case .oauth2OIDC: return "OAuth 2.0 / OIDC"
        case .ssoPassive: return "Enterprise SSO"
        case .cookieTimer: return "Web Session Cookie"
        }
    }
}

public enum SessionStatus: String, Codable, Sendable {
    case active
    case expiringSoon = "expiring_soon"
    case expired
    case refreshing
    case revoked
}

public enum SessionSignalSource: String, Codable, Sendable {
    case cookieExpiry = "cookie_expiry"
    case jwtClaim = "jwt_claim"
    case webAppHook = "webapp_hook"
    case http401 = "http_401"
    case loginRedirect = "login_redirect"
    case itemTimer = "item_timer"
    case oauthToken = "oauth_token"
}

public struct SessionPolicy: Codable, Hashable, Sendable {
    public var enabled: Bool
    public var reauthMode: SessionReauthMode
    public var authMechanism: SessionAuthMechanism
    public var sessionTtlMinutes: Int
    public var idleTimeoutMinutes: Int
    public var hardMaxLifetimeMinutes: Int
    public var notifyLeadMinutes: Int
    public var tokenEndpoint: String?
    public var loginUrl: String?
    public var lastAuthenticatedAt: String?
    public var lastRefreshedAt: String?
    public var tokenFamilyId: String?
    public var reuseDetected: Bool?

    public init(
        enabled: Bool = true,
        reauthMode: SessionReauthMode = .notifyOnly,
        authMechanism: SessionAuthMechanism = .cookieTimer,
        sessionTtlMinutes: Int = 60,
        idleTimeoutMinutes: Int = 30,
        hardMaxLifetimeMinutes: Int = 480,
        notifyLeadMinutes: Int = 5,
        tokenEndpoint: String? = nil,
        loginUrl: String? = nil,
        lastAuthenticatedAt: String? = nil,
        lastRefreshedAt: String? = nil,
        tokenFamilyId: String? = nil,
        reuseDetected: Bool? = nil
    ) {
        self.enabled = enabled
        self.reauthMode = reauthMode
        self.authMechanism = authMechanism
        self.sessionTtlMinutes = sessionTtlMinutes
        self.idleTimeoutMinutes = idleTimeoutMinutes
        self.hardMaxLifetimeMinutes = hardMaxLifetimeMinutes
        self.notifyLeadMinutes = notifyLeadMinutes
        self.tokenEndpoint = tokenEndpoint
        self.loginUrl = loginUrl
        self.lastAuthenticatedAt = lastAuthenticatedAt
        self.lastRefreshedAt = lastRefreshedAt
        self.tokenFamilyId = tokenFamilyId
        self.reuseDetected = reuseDetected
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.enabled = (try? c.decode(Bool.self, forKey: .enabled)) ?? true
        self.reauthMode = (try? c.decode(SessionReauthMode.self, forKey: .reauthMode)) ?? .notifyOnly
        self.authMechanism = (try? c.decode(SessionAuthMechanism.self, forKey: .authMechanism)) ?? .cookieTimer
        self.sessionTtlMinutes = (try? c.decode(Int.self, forKey: .sessionTtlMinutes)) ?? 60
        self.idleTimeoutMinutes = (try? c.decode(Int.self, forKey: .idleTimeoutMinutes)) ?? 30
        self.hardMaxLifetimeMinutes = (try? c.decode(Int.self, forKey: .hardMaxLifetimeMinutes)) ?? 480
        self.notifyLeadMinutes = (try? c.decode(Int.self, forKey: .notifyLeadMinutes)) ?? 5
        self.tokenEndpoint = try? c.decodeIfPresent(String.self, forKey: .tokenEndpoint)
        self.loginUrl = try? c.decodeIfPresent(String.self, forKey: .loginUrl)
        self.lastAuthenticatedAt = try? c.decodeIfPresent(String.self, forKey: .lastAuthenticatedAt)
        self.lastRefreshedAt = try? c.decodeIfPresent(String.self, forKey: .lastRefreshedAt)
        self.tokenFamilyId = try? c.decodeIfPresent(String.self, forKey: .tokenFamilyId)
        self.reuseDetected = try? c.decodeIfPresent(Bool.self, forKey: .reuseDetected)
    }
}

public struct TrackedSession: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var itemId: String?
    public var appTitle: String
    public var url: String
    public var domain: String
    public var authMechanism: SessionAuthMechanism
    public var reauthMode: SessionReauthMode
    public var status: SessionStatus
    public var source: SessionSignalSource
    public var startedAt: String
    public var lastActivityAt: String
    public var expiresAt: String?
    public var hardDeadlineAt: String?
    public var lastRefreshedAt: String?
    public var refreshCount: Int
    public var lastError: String?

    public init(
        id: String,
        itemId: String? = nil,
        appTitle: String,
        url: String,
        domain: String,
        authMechanism: SessionAuthMechanism = .cookieTimer,
        reauthMode: SessionReauthMode = .notifyOnly,
        status: SessionStatus = .active,
        source: SessionSignalSource = .cookieExpiry,
        startedAt: String = ISO8601DateFormatter().string(from: Date()),
        lastActivityAt: String = ISO8601DateFormatter().string(from: Date()),
        expiresAt: String? = nil,
        hardDeadlineAt: String? = nil,
        lastRefreshedAt: String? = nil,
        refreshCount: Int = 0,
        lastError: String? = nil
    ) {
        self.id = id
        self.itemId = itemId
        self.appTitle = appTitle
        self.url = url
        self.domain = domain
        self.authMechanism = authMechanism
        self.reauthMode = reauthMode
        self.status = status
        self.source = source
        self.startedAt = startedAt
        self.lastActivityAt = lastActivityAt
        self.expiresAt = expiresAt
        self.hardDeadlineAt = hardDeadlineAt
        self.lastRefreshedAt = lastRefreshedAt
        self.refreshCount = refreshCount
        self.lastError = lastError
    }
}

public struct SessionExpiryAlert: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var sessionId: String
    public var itemId: String?
    public var appTitle: String
    public var domain: String
    public var loginUrl: String
    public var severity: String // "warning", "expired", "security_revoked"
    public var message: String
    public var secondsRemaining: Int
    public var createdAt: String
    public var dismissed: Bool
}

// MARK: - Vault Item

public struct VaultItem: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var type: ItemType
    public var title: String
    public var username: String?
    public var password: String?
    public var urls: [String]
    public var notes: String?
    public var totpSecret: String?
    public var oauth: OAuthDetails?
    public var sessionPolicy: SessionPolicy?
    public var card: CardDetails?
    public var identity: IdentityDetails?
    public var alias: AliasDetails?
    public var authenticatorDetails: AuthenticatorDetails?
    public var customFields: [CustomField]?
    public var tags: [String]
    public var favorite: Bool
    public var trashed: Bool
    public var createdAt: String
    public var updatedAt: String
    public var usedRecoveryCodes: [Int]  // indices (0-based) of codes that have been used/ticked

    public init(
        id: String = UUID().uuidString,
        type: ItemType = .login,
        title: String,
        username: String? = nil,
        password: String? = nil,
        urls: [String] = [],
        notes: String? = nil,
        totpSecret: String? = nil,
        oauth: OAuthDetails? = nil,
        sessionPolicy: SessionPolicy? = nil,
        card: CardDetails? = nil,
        identity: IdentityDetails? = nil,
        alias: AliasDetails? = nil,
        authenticatorDetails: AuthenticatorDetails? = nil,
        customFields: [CustomField]? = nil,
        tags: [String] = [],
        favorite: Bool = false,
        trashed: Bool = false,
        createdAt: String = ISO8601DateFormatter().string(from: Date()),
        updatedAt: String = ISO8601DateFormatter().string(from: Date()),
        usedRecoveryCodes: [Int] = []
    ) {
        self.id = id
        self.type = type
        self.title = title
        self.username = username
        self.password = password
        self.urls = urls
        self.notes = notes
        self.totpSecret = totpSecret
        self.oauth = oauth
        self.sessionPolicy = sessionPolicy
        self.card = card
        self.identity = identity
        self.alias = alias
        self.authenticatorDetails = authenticatorDetails
        self.customFields = customFields
        self.tags = tags
        self.favorite = favorite
        self.trashed = trashed
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.usedRecoveryCodes = usedRecoveryCodes
    }

    public init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        self.id = try container.decode(String.self, forKey: .id)
        self.type = try container.decode(ItemType.self, forKey: .type)
        self.title = try container.decode(String.self, forKey: .title)
        self.username = try container.decodeIfPresent(String.self, forKey: .username)
        self.password = try container.decodeIfPresent(String.self, forKey: .password)
        self.urls = (try? container.decode([String].self, forKey: .urls)) ?? []
        self.notes = try container.decodeIfPresent(String.self, forKey: .notes)
        self.totpSecret = try container.decodeIfPresent(String.self, forKey: .totpSecret)
        self.oauth = try container.decodeIfPresent(OAuthDetails.self, forKey: .oauth)
        self.sessionPolicy = try container.decodeIfPresent(SessionPolicy.self, forKey: .sessionPolicy)
        self.card = try container.decodeIfPresent(CardDetails.self, forKey: .card)
        self.identity = try container.decodeIfPresent(IdentityDetails.self, forKey: .identity)
        self.alias = try container.decodeIfPresent(AliasDetails.self, forKey: .alias)
        self.authenticatorDetails = try container.decodeIfPresent(AuthenticatorDetails.self, forKey: .authenticatorDetails)
        self.customFields = try container.decodeIfPresent([CustomField].self, forKey: .customFields)
        self.tags = (try? container.decode([String].self, forKey: .tags)) ?? []
        self.favorite = (try? container.decode(Bool.self, forKey: .favorite)) ?? false
        self.trashed = (try? container.decode(Bool.self, forKey: .trashed)) ?? false
        self.createdAt = (try? container.decode(String.self, forKey: .createdAt)) ?? ISO8601DateFormatter().string(from: Date())
        self.updatedAt = (try? container.decode(String.self, forKey: .updatedAt)) ?? ISO8601DateFormatter().string(from: Date())
        self.usedRecoveryCodes = (try? container.decode([Int].self, forKey: .usedRecoveryCodes)) ?? []
    }

    public var displaySubtitle: String {
        if isRecoveryCode {
            let count = recoveryCodesCount
            return count > 0 ? "\(count) Recovery Codes" : "Recovery Codes"
        }
        if let u = username, !u.isEmpty { return u }
        if let fn = identity?.fullName, !fn.isEmpty { return fn }
        if let ch = card?.cardholderName, !ch.isEmpty { return ch }
        if let al = alias?.aliasEmail, !al.isEmpty { return al }
        return type.displayName
    }

    public var displayAccountName: String? {
        if let u = username, !u.isEmpty { return u }
        if let e = oauth?.accountEmail, !e.isEmpty { return e }
        if let fn = identity?.fullName, !fn.isEmpty { return fn }
        if let ch = card?.cardholderName, !ch.isEmpty { return ch }
        if let al = alias?.aliasEmail, !al.isEmpty { return al }
        return nil
    }
}

// MARK: - Vault Folder

public struct VaultFolder: Codable, Identifiable, Hashable, Sendable {
    public var id: String
    public var name: String

    public init(id: String = UUID().uuidString, name: String) {
        self.id = id
        self.name = name
    }
}

// MARK: - VaultItem Folder Management

extension VaultItem {
    /// Determines whether this item belongs to the specified folder.
    public func belongsTo(folder: VaultFolder, allFolders: [VaultFolder]) -> Bool {
        guard !self.trashed else { return false }

        // 1. Authoritative ID match
        if self.tags.contains(folder.id) { return true }

        // 2. Exact folder name match (case-insensitive)
        if self.tags.contains(where: { $0.lowercased() == folder.name.lowercased() }) { return true }

        // 3. Special legacy fallback for "Imported" folder ONLY if item has not been assigned to any other folder
        if folder.name.lowercased() == "imported" {
            let otherFolderIds = Set(allFolders.filter { $0.id != folder.id }.map { $0.id })
            let otherFolderNames = Set(allFolders.filter { $0.id != folder.id }.map { $0.name.lowercased() })
            let isAssignedToOtherFolder = self.tags.contains(where: { tag in
                otherFolderIds.contains(tag) || otherFolderNames.contains(tag.lowercased())
            })
            if !isAssignedToOtherFolder {
                return self.tags.contains(where: {
                    let lower = $0.lowercased()
                    return lower == "imported" || lower.contains("keychain") || lower.contains("passwords") || lower.contains("import")
                })
            }
        }

        return false
    }

    /// Resolves the current folder that this item belongs to from the given folder list.
    public func currentFolder(in allFolders: [VaultFolder]) -> VaultFolder? {
        // 1. Check non-imported folders first
        let nonImportedFolders = allFolders.filter { $0.name.lowercased() != "imported" }
        if let match = nonImportedFolders.first(where: { f in
            self.tags.contains(f.id) || self.tags.contains(where: { $0.lowercased() == f.name.lowercased() })
        }) {
            return match
        }

        // 2. Check for explicit "Imported" folder
        if let importFolder = allFolders.first(where: { $0.name.lowercased() == "imported" }) {
            if self.tags.contains(importFolder.id) || self.tags.contains(where: { $0.lowercased() == "imported" }) {
                return importFolder
            }
            if self.tags.contains(where: {
                let lower = $0.lowercased()
                return lower.contains("keychain") || lower.contains("passwords") || lower.contains("import")
            }) {
                return importFolder
            }
        }

        return nil
    }

    /// Cleanly updates the item's folder association, persisting both ID and name and pruning legacy import tags.
    public mutating func setFolder(_ targetFolder: VaultFolder?, allFolders: [VaultFolder]) {
        let folderIds = Set(allFolders.map { $0.id })
        let folderNames = Set(allFolders.map { $0.name.lowercased() })

        var newTags = self.tags.filter { tag in
            let lower = tag.lowercased()
            if folderIds.contains(tag) || folderNames.contains(lower) { return false }
            if lower == "imported" || lower.contains("keychain") || lower.contains("passwords") || lower.contains("import") {
                return false
            }
            return true
        }

        if let target = targetFolder {
            newTags.append(target.id)
            newTags.append(target.name)
        }

        self.tags = newTags
        self.updatedAt = ISO8601DateFormatter().string(from: Date())
    }
}

// MARK: - Vault Settings

public struct VaultSettings: Codable, Hashable, Sendable {
    public var autoLockMinutes: Int
    public var clearClipboardSeconds: Int
    public var biometricsEnabled: Bool
    public var defaultPasswordLength: Int
    public var keychainSyncEnabled: Bool
    
    // Malicious Site Shield & Connected Accounts
    public var maliciousSiteShieldEnabled: Bool
    public var connectedAccountProvider: String? // "google", "microsoft", "proton", "custom"
    public var connectedAccountEmail: String?
    public var isAccountConnected: Bool?
    public var connectedAccountToken: String?
    public var customForwardingEmail: String?
    public var autoMaskUntrustedSites: Bool
    public var threatSensitivity: String // "high", "balanced", "low"
    public var smartDomainTreeEnabled: Bool
    public var accessibilityAutofillEnabled: Bool
    public var autofillHotkeyKeyCode: Int
    public var autofillHotkeyModifiers: UInt
    public var autofillHotkeyDisplay: String

    // Hardware Security Key (FIDO2 / YubiKey)
    public var hardwareKeyEnabled: Bool
    public var hardwareKeyName: String?
    public var hardwareKeyEnrolledDate: String?
    public var hardwareKeyUnlockMode: String // "hardware_only", "password_plus_hardware"

    // Password Health Ignored Issues
    public var ignoredHealthIssueIds: [String]

    // Session Expiration & Auto-Login Preferences
    public var sessionMonitorEnabled: Bool
    public var defaultSessionWarnMinutes: Int
    public var defaultSessionTtlMinutes: Int
    public var defaultHardMaxLifetimeMinutes: Int
    public var autoOAuthRefreshEnabled: Bool
    public var sessionDesktopNotificationsEnabled: Bool

    public static let `default` = VaultSettings(
        autoLockMinutes: 5,
        clearClipboardSeconds: 30,
        biometricsEnabled: false,
        defaultPasswordLength: 20,
        keychainSyncEnabled: false,
        maliciousSiteShieldEnabled: true,
        connectedAccountProvider: "google",
        connectedAccountEmail: "naetik.arvind@gmail.com",
        isAccountConnected: true,
        connectedAccountToken: nil,
        customForwardingEmail: nil,
        autoMaskUntrustedSites: true,
        threatSensitivity: "balanced",
        smartDomainTreeEnabled: true,
        accessibilityAutofillEnabled: true,
        autofillHotkeyKeyCode: 42,
        autofillHotkeyModifiers: 1048576,
        autofillHotkeyDisplay: "⌘\\",
        hardwareKeyEnabled: false,
        hardwareKeyName: nil,
        hardwareKeyEnrolledDate: nil,
        hardwareKeyUnlockMode: "hardware_only",
        ignoredHealthIssueIds: [],
        sessionMonitorEnabled: true,
        defaultSessionWarnMinutes: 5,
        defaultSessionTtlMinutes: 0,
        defaultHardMaxLifetimeMinutes: 480,
        autoOAuthRefreshEnabled: true,
        sessionDesktopNotificationsEnabled: true
    )

    public init(
        autoLockMinutes: Int = 5,
        clearClipboardSeconds: Int = 30,
        biometricsEnabled: Bool = false,
        defaultPasswordLength: Int = 20,
        keychainSyncEnabled: Bool = false,
        maliciousSiteShieldEnabled: Bool = true,
        connectedAccountProvider: String? = "google",
        connectedAccountEmail: String? = "naetik.arvind@gmail.com",
        isAccountConnected: Bool? = true,
        connectedAccountToken: String? = nil,
        customForwardingEmail: String? = nil,
        autoMaskUntrustedSites: Bool = true,
        threatSensitivity: String = "balanced",
        smartDomainTreeEnabled: Bool = true,
        accessibilityAutofillEnabled: Bool = true,
        autofillHotkeyKeyCode: Int = 42,
        autofillHotkeyModifiers: UInt = 1048576,
        autofillHotkeyDisplay: String = "⌘\\",
        hardwareKeyEnabled: Bool = false,
        hardwareKeyName: String? = nil,
        hardwareKeyEnrolledDate: String? = nil,
        hardwareKeyUnlockMode: String = "hardware_only",
        ignoredHealthIssueIds: [String] = [],
        sessionMonitorEnabled: Bool = true,
        defaultSessionWarnMinutes: Int = 5,
        defaultSessionTtlMinutes: Int = 0,
        defaultHardMaxLifetimeMinutes: Int = 480,
        autoOAuthRefreshEnabled: Bool = true,
        sessionDesktopNotificationsEnabled: Bool = true
    ) {
        self.autoLockMinutes = autoLockMinutes
        self.clearClipboardSeconds = clearClipboardSeconds
        self.biometricsEnabled = biometricsEnabled
        self.defaultPasswordLength = defaultPasswordLength
        self.keychainSyncEnabled = keychainSyncEnabled
        self.maliciousSiteShieldEnabled = maliciousSiteShieldEnabled
        self.connectedAccountProvider = connectedAccountProvider
        self.connectedAccountEmail = connectedAccountEmail
        self.isAccountConnected = isAccountConnected
        self.connectedAccountToken = connectedAccountToken
        self.customForwardingEmail = customForwardingEmail
        self.autoMaskUntrustedSites = autoMaskUntrustedSites
        self.threatSensitivity = threatSensitivity
        self.smartDomainTreeEnabled = smartDomainTreeEnabled
        self.accessibilityAutofillEnabled = accessibilityAutofillEnabled
        self.autofillHotkeyKeyCode = autofillHotkeyKeyCode
        self.autofillHotkeyModifiers = autofillHotkeyModifiers
        self.autofillHotkeyDisplay = autofillHotkeyDisplay
        self.hardwareKeyEnabled = hardwareKeyEnabled
        self.hardwareKeyName = hardwareKeyName
        self.hardwareKeyEnrolledDate = hardwareKeyEnrolledDate
        self.hardwareKeyUnlockMode = hardwareKeyUnlockMode
        self.ignoredHealthIssueIds = ignoredHealthIssueIds
        self.sessionMonitorEnabled = sessionMonitorEnabled
        self.defaultSessionWarnMinutes = defaultSessionWarnMinutes
        self.defaultSessionTtlMinutes = defaultSessionTtlMinutes
        self.defaultHardMaxLifetimeMinutes = defaultHardMaxLifetimeMinutes
        self.autoOAuthRefreshEnabled = autoOAuthRefreshEnabled
        self.sessionDesktopNotificationsEnabled = sessionDesktopNotificationsEnabled
    }

    public init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        self.autoLockMinutes = try container.decodeIfPresent(Int.self, forKey: .autoLockMinutes) ?? 5
        self.clearClipboardSeconds = try container.decodeIfPresent(Int.self, forKey: .clearClipboardSeconds) ?? 30
        self.biometricsEnabled = try container.decodeIfPresent(Bool.self, forKey: .biometricsEnabled) ?? false
        self.defaultPasswordLength = try container.decodeIfPresent(Int.self, forKey: .defaultPasswordLength) ?? 20
        self.keychainSyncEnabled = try container.decodeIfPresent(Bool.self, forKey: .keychainSyncEnabled) ?? false
        self.maliciousSiteShieldEnabled = try container.decodeIfPresent(Bool.self, forKey: .maliciousSiteShieldEnabled) ?? true
        self.connectedAccountProvider = try container.decodeIfPresent(String.self, forKey: .connectedAccountProvider) ?? "google"
        self.connectedAccountEmail = try container.decodeIfPresent(String.self, forKey: .connectedAccountEmail) ?? "naetik.arvind@gmail.com"
        self.isAccountConnected = try container.decodeIfPresent(Bool.self, forKey: .isAccountConnected) ?? (self.connectedAccountEmail != nil && !(self.connectedAccountEmail?.isEmpty ?? true))
        self.connectedAccountToken = try container.decodeIfPresent(String.self, forKey: .connectedAccountToken)
        self.customForwardingEmail = try container.decodeIfPresent(String.self, forKey: .customForwardingEmail)
        self.autoMaskUntrustedSites = try container.decodeIfPresent(Bool.self, forKey: .autoMaskUntrustedSites) ?? true
        self.threatSensitivity = try container.decodeIfPresent(String.self, forKey: .threatSensitivity) ?? "balanced"
        self.smartDomainTreeEnabled = try container.decodeIfPresent(Bool.self, forKey: .smartDomainTreeEnabled) ?? true
        self.accessibilityAutofillEnabled = try container.decodeIfPresent(Bool.self, forKey: .accessibilityAutofillEnabled) ?? true
        self.autofillHotkeyKeyCode = try container.decodeIfPresent(Int.self, forKey: .autofillHotkeyKeyCode) ?? 42
        self.autofillHotkeyModifiers = try container.decodeIfPresent(UInt.self, forKey: .autofillHotkeyModifiers) ?? 1048576
        self.autofillHotkeyDisplay = try container.decodeIfPresent(String.self, forKey: .autofillHotkeyDisplay) ?? "⌘\\"
        self.hardwareKeyEnabled = try container.decodeIfPresent(Bool.self, forKey: .hardwareKeyEnabled) ?? false
        self.hardwareKeyName = try container.decodeIfPresent(String.self, forKey: .hardwareKeyName)
        self.hardwareKeyEnrolledDate = try container.decodeIfPresent(String.self, forKey: .hardwareKeyEnrolledDate)
        self.hardwareKeyUnlockMode = try container.decodeIfPresent(String.self, forKey: .hardwareKeyUnlockMode) ?? "hardware_only"
        self.ignoredHealthIssueIds = try container.decodeIfPresent([String].self, forKey: .ignoredHealthIssueIds) ?? []
        self.sessionMonitorEnabled = try container.decodeIfPresent(Bool.self, forKey: .sessionMonitorEnabled) ?? true
        self.defaultSessionWarnMinutes = try container.decodeIfPresent(Int.self, forKey: .defaultSessionWarnMinutes) ?? 5
        self.defaultSessionTtlMinutes = try container.decodeIfPresent(Int.self, forKey: .defaultSessionTtlMinutes) ?? 0
        self.defaultHardMaxLifetimeMinutes = try container.decodeIfPresent(Int.self, forKey: .defaultHardMaxLifetimeMinutes) ?? 480
        self.autoOAuthRefreshEnabled = try container.decodeIfPresent(Bool.self, forKey: .autoOAuthRefreshEnabled) ?? true
        self.sessionDesktopNotificationsEnabled = try container.decodeIfPresent(Bool.self, forKey: .sessionDesktopNotificationsEnabled) ?? true
    }
}

// MARK: - Vault Payload

public struct VaultPayload: Codable, Sendable {
    public var version: Int
    public var items: [VaultItem]
    public var folders: [VaultFolder]
    public var settings: VaultSettings
    public var updatedAt: String
}

// MARK: - Duplicate & Reused Detection Models

public struct DuplicateAccountGroup: Codable, Identifiable, Hashable, Sendable {
    public var id: String // Unique account key, e.g. "normalizedDomain_normalizedUser"
    public var title: String
    public var username: String
    public var items: [VaultItem]
    public var isExactMatch: Bool // All passwords and secrets are identical

    public init(id: String, title: String, username: String, items: [VaultItem], isExactMatch: Bool) {
        self.id = id
        self.title = title
        self.username = username
        self.items = items
        self.isExactMatch = isExactMatch
    }
}

public struct ReusedPasswordGroup: Identifiable, Hashable, Sendable {
    public var id: String
    public var password: String
    public var items: [VaultItem]

    public init(id: String = UUID().uuidString, password: String, items: [VaultItem]) {
        self.id = id
        self.password = password
        self.items = items
    }
}

public enum ImportDuplicateStrategy: String, CaseIterable, Identifiable, Sendable {
    case updateExisting = "update_existing"
    case skipDuplicate = "skip_duplicate"
    case keepBoth = "keep_both"

    public var id: String { rawValue }

    public var title: String {
        switch self {
        case .updateExisting: return "Update Existing"
        case .skipDuplicate: return "Skip Duplicates"
        case .keepBoth: return "Keep Both"
        }
    }

    public var description: String {
        switch self {
        case .updateExisting: return "Overwrites and enriches matching vault items with newer data from the file."
        case .skipDuplicate: return "Keeps current vault entries untouched and only adds new unique logins."
        case .keepBoth: return "Adds duplicate items as separate entries with a numbered copy indicator."
        }
    }

    public var iconName: String {
        switch self {
        case .updateExisting: return "arrow.triangle.2.circlepath.circle.fill"
        case .skipDuplicate: return "forward.fill"
        case .keepBoth: return "plus.square.fill.on.square.fill"
        }
    }
}

public enum FileImportItemStatus: String, CaseIterable, Identifiable, Sendable {
    case new = "new"
    case exactMatch = "exact_match"
    case conflict = "conflict"
    case smartCombine = "smart_combine"

    public var id: String { rawValue }

    public var displayName: String {
        switch self {
        case .new: return "New Item"
        case .exactMatch: return "Exact Duplicate"
        case .conflict: return "Conflicting Duplicate"
        case .smartCombine: return "Smart Combine"
        }
    }
}

public struct FileImportComparisonItem: Identifiable, Hashable, Sendable {
    public var id: String
    public var fileItem: VaultItem
    public var matchedVaultItem: VaultItem?
    public var status: FileImportItemStatus
    public var selectedStrategy: ImportDuplicateStrategy

    public init(
        id: String = UUID().uuidString,
        fileItem: VaultItem,
        matchedVaultItem: VaultItem? = nil,
        status: FileImportItemStatus,
        selectedStrategy: ImportDuplicateStrategy = .updateExisting
    ) {
        self.id = id
        self.fileItem = fileItem
        self.matchedVaultItem = matchedVaultItem
        self.status = status
        self.selectedStrategy = selectedStrategy
    }
}

public struct FileImportComparisonResult: Identifiable, Sendable {
    public var id: String
    public var items: [FileImportComparisonItem]
    public var fileName: String?

    public init(id: String = UUID().uuidString, items: [FileImportComparisonItem], fileName: String? = nil) {
        self.id = id
        self.items = items
        self.fileName = fileName
    }

    public var newCount: Int {
        items.filter { $0.status == .new }.count
    }

    public var exactMatchCount: Int {
        items.filter { $0.status == .exactMatch }.count
    }

    public var conflictCount: Int {
        items.filter { $0.status == .conflict }.count
    }

    public var smartCombineCount: Int {
        items.filter { $0.status == .smartCombine }.count
    }

    public var duplicateCount: Int {
        exactMatchCount + conflictCount
    }
}

// MARK: - 2FA & Recovery Codes Helpers

extension VaultItem {
    /// Determines whether this item represents a set of 2FA recovery / backup codes.
    public var isRecoveryCode: Bool {
        if !usedRecoveryCodes.isEmpty {
            return true
        }
        if tags.contains(where: { $0.caseInsensitiveCompare("Recovery Codes") == .orderedSame || $0.caseInsensitiveCompare("Recovery") == .orderedSame }) {
            return true
        }
        let lowerTitle = title.lowercased()
        let recoveryTitleKeywords = [
            "recovery code", "recovery codes", "recovery-code", "recovery-codes", "recovery_code", "recovery_codes",
            "backup code", "backup codes", "backup-code", "backup-codes", "backup_code", "backup_codes",
            "recovery key", "recovery keys", "recovery-key", "recovery-keys",
            "emergency kit", "emergency code", "emergency codes",
            "2fa backup", "2fa recovery", "mfa backup", "mfa recovery",
            "scratch code", "scratch codes", "one-time code", "one-time codes", "onetime code", "rescue code"
        ]
        if recoveryTitleKeywords.contains(where: { lowerTitle.contains($0) }) ||
           (type == .secureNote && (lowerTitle.contains("recovery") || lowerTitle.contains("backup"))) {
            return true
        }
        if let notes = notes, !notes.isEmpty {
            let lowerNotes = notes.lowercased()
            if recoveryTitleKeywords.contains(where: { lowerNotes.contains($0) }) {
                return true
            }
            let lines = notes.components(separatedBy: .newlines)
                .map { $0.trimmingCharacters(in: .whitespaces) }
                .filter { !$0.isEmpty && !$0.hasPrefix("#") && !$0.hasPrefix("//") }
            if lines.count >= 2 && lines.count <= 36 {
                let sample = Array(lines.prefix(8))
                let regex = try? NSRegularExpression(pattern: "^[a-zA-Z0-9]{4,}(-[a-zA-Z0-9]{3,})*$")
                let matches = sample.filter { line in
                    let range = NSRange(location: 0, length: line.utf16.count)
                    return regex?.firstMatch(in: line, range: range) != nil
                }.count
                if matches >= max(1, sample.count / 2) {
                    return true
                }
            }
        }
        return false
    }

    /// Determines whether this item has a live TOTP software authenticator attached or is an authenticator item.
    public var isAuthenticator: Bool {
        return self.type == .authenticator || !(self.totpSecret ?? "").isEmpty
    }

    /// Determines whether this item falls under the overarching 2FA category.
    public var is2FA: Bool {
        return isAuthenticator || isRecoveryCode
    }

    /// Extracted list of recovery codes if this item is a recovery code note.
    public var recoveryCodesList: [String] {
        guard let notes = notes, !notes.isEmpty else { return [] }
        let headerPrefixes = [
            "username:", "user:", "account:", "email:", "login:",
            "url:", "website:", "service:", "issuer:", "http://", "https://"
        ]
        return notes.components(separatedBy: .newlines)
            .map { raw -> String in
                var line = raw.trimmingCharacters(in: .whitespacesAndNewlines)
                // Strip simple bullet/numbered prefixes like "1. ", "1) ", "- ", "* "
                if let range = line.range(of: #"^(?:\d+[\.\)]\s+|[-*•]\s+)"#, options: .regularExpression) {
                    line = String(line[range.upperBound...]).trimmingCharacters(in: .whitespaces)
                }
                return line
            }
            .filter { line in
                guard !line.isEmpty, !line.hasPrefix("#"), !line.hasPrefix("//") else { return false }
                let lower = line.lowercased()
                if headerPrefixes.contains(where: { lower.hasPrefix($0) }) { return false }
                return true
            }
    }

    /// Count of individual recovery codes.
    public var recoveryCodesCount: Int {
        recoveryCodesList.count
    }
}

