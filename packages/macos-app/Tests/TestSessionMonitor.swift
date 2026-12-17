import Foundation

@main
struct TestSessionMonitor {
    @MainActor
    static func main() {
        print("=== Running Session Expiration & Guardrail Tests (macOS) ===")

        let monitor = SessionMonitorService.shared
        let now = Date()
        let iso = ISO8601DateFormatter()

        // 1. Legacy VaultItem & VaultSettings backward-compatible JSON decoding
        print("\n[1] Testing Backward-Compatible Model Decoding...")
        let legacyItemJson = """
        {
          "id": "legacy-1",
          "type": "login",
          "title": "Legacy Site",
          "urls": ["https://legacy.example.com"],
          "tags": [],
          "favorite": false,
          "trashed": false,
          "createdAt": "2026-01-01T00:00:00Z",
          "updatedAt": "2026-01-01T00:00:00Z"
        }
        """.data(using: .utf8)!
        let decodedItem = try! JSONDecoder().decode(VaultItem.self, from: legacyItemJson)
        assert(decodedItem.sessionPolicy == nil, "Legacy VaultItem should decode with nil sessionPolicy")

        let legacySettingsJson = """
        {
          "autoLockMinutes": 10,
          "clearClipboardSeconds": 30,
          "biometricsEnabled": true,
          "defaultPasswordLength": 20,
          "keychainSyncEnabled": false,
          "maliciousSiteShieldEnabled": true,
          "autoMaskUntrustedSites": true,
          "threatSensitivity": "balanced",
          "smartDomainTreeEnabled": true,
          "accessibilityAutofillEnabled": true,
          "autofillHotkeyKeyCode": 42,
          "autofillHotkeyModifiers": 1048576,
          "autofillHotkeyDisplay": "⌘\\\\",
          "hardwareKeyEnabled": false,
          "hardwareKeyUnlockMode": "hardware_only",
          "ignoredHealthIssueIds": []
        }
        """.data(using: .utf8)!
        let decodedSettings = try! JSONDecoder().decode(VaultSettings.self, from: legacySettingsJson)
        assert(decodedSettings.sessionMonitorEnabled == true, "Default sessionMonitorEnabled should be true")
        assert(decodedSettings.defaultSessionWarnMinutes == 5, "Default warn minutes should be 5")
        print("✓ Backward-compatible JSON decoding passed.")

        // 2. Guardrail conflict resolution: password_mfa must never silently auto-login
        print("\n[2] Testing Conflict Guardrail (Never Replay Passwords Unattended)...")
        let passwordItem = VaultItem(
            id: "pw-1",
            type: .login,
            title: "Corporate Portal",
            username: "user@corp.com",
            password: "SecretPassword!",
            urls: ["https://portal.corp.com"],
            sessionPolicy: SessionPolicy(
                enabled: true,
                reauthMode: .autoOAuthRefresh, // Misconfigured auto mode without OAuth refresh token
                authMechanism: .passwordMFA,
                sessionTtlMinutes: 30,
                idleTimeoutMinutes: 15,
                hardMaxLifetimeMinutes: 480,
                notifyLeadMinutes: 5
            )
        )
        let expiredSession = TrackedSession(
            id: "portal.corp.com:pw-1",
            itemId: "pw-1",
            appTitle: "Corporate Portal",
            url: "https://portal.corp.com",
            domain: "portal.corp.com",
            authMechanism: .passwordMFA,
            reauthMode: .autoOAuthRefresh,
            status: .expired,
            source: .loginRedirect,
            startedAt: iso.string(from: now.addingTimeInterval(-1800)),
            lastActivityAt: iso.string(from: now),
            expiresAt: iso.string(from: now.addingTimeInterval(-10))
        )
        let evalPw = monitor.evaluate(session: expiredSession, item: passwordItem, settings: .default, now: now)
        assert(evalPw.canSilentRefresh == false, "Password-only login must never silently auto-refresh")
        assert(evalPw.decision == .promptExpired, "Expired password login must prompt interactively")
        print("✓ Password-only conflict guardrail passed.")

        // 3. OAuth refresh token eligible BEFORE hard max cap, blocked AFTER hard max cap
        print("\n[3] Testing OAuth Refresh Eligibility & Hard-Max Lifetime Cap...")
        let oauthItem = VaultItem(
            id: "oauth-1",
            type: .login,
            title: "Cloud IDE",
            username: "dev@cloud.dev",
            urls: ["https://ide.cloud.dev"],
            oauth: OAuthDetails(
                provider: "google",
                accountEmail: "dev@cloud.dev",
                accessToken: "acc-1",
                refreshToken: "ref-1",
                expiresAt: iso.string(from: now.addingTimeInterval(45))
            ),
            sessionPolicy: SessionPolicy(
                enabled: true,
                reauthMode: .autoOAuthRefresh,
                authMechanism: .oauth2OIDC,
                sessionTtlMinutes: 60,
                idleTimeoutMinutes: 30,
                hardMaxLifetimeMinutes: 480,
                notifyLeadMinutes: 5
            )
        )
        let validOAuthSession = TrackedSession(
            id: "ide.cloud.dev:oauth-1",
            itemId: "oauth-1",
            appTitle: "Cloud IDE",
            url: "https://ide.cloud.dev",
            domain: "ide.cloud.dev",
            authMechanism: .oauth2OIDC,
            reauthMode: .autoOAuthRefresh,
            status: .expiringSoon,
            source: .oauthToken,
            startedAt: iso.string(from: now.addingTimeInterval(-3600)),
            lastActivityAt: iso.string(from: now),
            expiresAt: iso.string(from: now.addingTimeInterval(45))
        )
        let evalOAuthOk = monitor.evaluate(session: validOAuthSession, item: oauthItem, settings: .default, now: now)
        assert(evalOAuthOk.canSilentRefresh == true, "Valid OAuth token inside hard cap should permit silent refresh")
        assert(evalOAuthOk.decision == .autoRefresh, "Near-expiry OAuth session should decide .autoRefresh")

        var cappedSession = validOAuthSession
        cappedSession.startedAt = iso.string(from: now.addingTimeInterval(-(9 * 3600))) // 9h > 8h max
        let evalOAuthCapped = monitor.evaluate(session: cappedSession, item: oauthItem, settings: .default, now: now)
        assert(evalOAuthCapped.hardCapReached == true, "Hard lifetime cap must be flagged")
        assert(evalOAuthCapped.canSilentRefresh == false, "Silent refresh must be blocked after hard max lifetime")
        assert(evalOAuthCapped.decision == .promptExpired, "Hard cap must force interactive prompt")
        print("✓ OAuth silent refresh & hard max lifetime cap passed.")

        // 4. Token reuse detection fails closed
        print("\n[4] Testing Refresh Token Reuse Revocation Guard...")
        var revokedItem = oauthItem
        revokedItem.sessionPolicy?.reuseDetected = true
        let evalRevoked = monitor.evaluate(session: validOAuthSession, item: revokedItem, settings: .default, now: now)
        assert(evalRevoked.decision == .revokeSecurity, "Reuse detection must force security revocation")
        assert(evalRevoked.canSilentRefresh == false, "Revoked token family must forbid silent refresh")
        print("✓ Reuse revocation guard passed.")

        print("\n[5] Testing Closed-Tab Sync, Removal & Domain Matching...")
        assert(SessionMonitorService.domainsMatch("mail.google.com", "google.com") == true, "Subdomain must match root domain")
        assert(SessionMonitorService.domainsMatch("www.github.com", "app.github.com") == true, "Sibling subdomains after www strip must match")
        assert(SessionMonitorService.domainsMatch("github.com", "gitlab.com") == false, "Unrelated domains must not match")

        let ghSess = TrackedSession(
            id: "github.com:tab-1",
            appTitle: "GitHub",
            url: "https://github.com/settings",
            domain: "github.com"
        )
        let googleSess = TrackedSession(
            id: "mail.google.com:tab-2",
            appTitle: "Gmail",
            url: "https://mail.google.com",
            domain: "mail.google.com"
        )
        let closedSess = TrackedSession(
            id: "linear.app:tab-3",
            appTitle: "Linear",
            url: "https://linear.app",
            domain: "linear.app",
            status: .expired
        )
        let closedAlert = SessionExpiryAlert(
            id: "alert-linear",
            sessionId: closedSess.id,
            itemId: nil,
            appTitle: "Linear",
            domain: "linear.app",
            loginUrl: "https://linear.app/login",
            severity: "expired",
            message: "linear.app session expired.",
            secondsRemaining: 0,
            createdAt: iso.string(from: now),
            dismissed: false
        )

        monitor.applyRemoteSnapshot(
            sessions: [ghSess, googleSess, closedSess],
            alerts: [closedAlert],
            auditLog: [],
            isMonitoring: false
        )
        assert(monitor.trackedSessions.count == 3, "Expected 3 seeded snapshot sessions")

        let prunedCount = monitor.syncActiveTabs(activeDomains: ["www.github.com", "google.com"])
        assert(prunedCount == 2, "Expected closed linear.app and closed mail.google.com (under google.com) to be pruned")
        assert(monitor.trackedSessions.count == 1, "Expected 1 exact open-tab session remaining")
        assert(!monitor.trackedSessions.contains(where: { $0.id == closedSess.id }), "Closed tab session must be removed")
        assert(!monitor.trackedSessions.contains(where: { $0.id == googleSess.id }), "Closed Google subdomain must not stay alive under www.google.com")
        assert(!monitor.activeAlerts.contains(where: { $0.sessionId == closedSess.id }), "Alerts for closed tab sessions must be removed")

        assert(monitor.removeSession(id: ghSess.id) == true, "removeSession must delete matching session")
        assert(monitor.trackedSessions.isEmpty, "Expected 0 sessions remaining after removing last open tab")
        monitor.applyRemoteSnapshot(sessions: [ghSess], alerts: [closedAlert], auditLog: [], isMonitoring: false)
        monitor.clearAllSessions()
        assert(monitor.trackedSessions.isEmpty, "clearAllSessions must remove all tracked sessions")
        assert(monitor.activeAlerts.isEmpty, "clearAllSessions must remove all session alerts")

        // 6. Per-tab pruning on same website when one tab closes while another stays open
        let tab10 = TrackedSession(
            id: "replit.com:item-1:tab-10",
            itemId: "item-1",
            appTitle: "Replit",
            url: "https://replit.com/@a/one",
            domain: "replit.com"
        )
        let tab11 = TrackedSession(
            id: "replit.com:item-1:tab-11",
            itemId: "item-1",
            appTitle: "Replit",
            url: "https://replit.com/@a/two",
            domain: "replit.com"
        )
        monitor.applyRemoteSnapshot(sessions: [tab10, tab11], alerts: [], auditLog: [], isMonitoring: false)
        let prunedSibling = monitor.syncActiveTabs(activeDomains: ["replit.com"], activeSessionIds: [tab11.id])
        assert(prunedSibling == 1, "Closing tab-10 while tab-11 remains open must prune only tab-10")
        assert(monitor.trackedSessions.map(\.id) == [tab11.id], "Only open tab-11 session should remain")
        monitor.clearAllSessions()
        print("✓ Closed-tab sync, removal & domain matching passed.")

        // 7. Healthy long-running cookie session without explicit item hardMaxLifetime must remain healthy
        let longHealthyCookieSession = TrackedSession(
            id: "github.com:tab-99",
            appTitle: "GitHub",
            url: "https://github.com/issues",
            domain: "github.com",
            authMechanism: .cookieTimer,
            reauthMode: .notifyOnly,
            status: .active,
            source: .cookieExpiry,
            startedAt: iso.string(from: now.addingTimeInterval(-(10 * 3600))),
            lastActivityAt: iso.string(from: now),
            expiresAt: iso.string(from: now.addingTimeInterval(14 * 86400))
        )
        let longEval = monitor.evaluate(session: longHealthyCookieSession, item: nil, settings: .default, now: now)
        assert(longEval.hardCapReached == false, "Healthy cookie session without explicit policy must not hit 8h hard cap")
        assert(longEval.decision == .healthy, "Long-lived cookie session should remain healthy")

        _ = monitor.reportEvent(
            sessionId: "app.example.com:tab-55",
            url: "https://app.example.com/app",
            domain: "app.example.com",
            status: .active,
            source: .cookieExpiry,
            ttlSeconds: 90
        )
        let clearedRes = monitor.reportEvent(
            sessionId: "app.example.com:tab-55",
            url: "https://app.example.com/app",
            domain: "app.example.com",
            status: .active,
            source: .cookieExpiry,
            clearExpiry: true
        )
        assert(clearedRes.session.expiresAt == nil, "clearExpiry must drop old short timeout")
        assert(clearedRes.evaluation.decision == .healthy, "Cleared session-only cookie must return to healthy")
        monitor.clearAllSessions()

        print("\n✅ All SessionMonitor macOS Tests Passed!")
    }
}
