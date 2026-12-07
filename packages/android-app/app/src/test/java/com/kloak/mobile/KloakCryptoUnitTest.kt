package com.kloak.mobile

import com.kloak.mobile.autofill.DomainMatcher
import com.kloak.mobile.crypto.KloakCrypto
import com.kloak.mobile.crypto.TotpEngine
import com.kloak.mobile.crypto.X25519
import com.kloak.mobile.models.*
import com.kloak.mobile.sync.VaultMerge
import kotlinx.serialization.json.JsonObject
import org.junit.Assert.*
import org.junit.Test

class KloakCryptoUnitTest {
    @Test
    fun rfc7748X25519TestVectorMatchesExactly() {
        val scalar = KloakCrypto.hexToBytes("a546e36bf0527c9d3b16154b82465edd62144c0ac1fc5a18506a2244ba449ac4")
        val u = KloakCrypto.hexToBytes("e6db6867583030db3594c1a424b15f7c726624ec26b3353b10a903a6d0ab1c4c")
        val actual = X25519.scalarMult(scalar, u)
        val expected = "c3da55379de9c6908e94ea4df28d084f32eccf03491c71f754b4075577a28552"
        with(KloakCrypto) {
            assertEquals(expected, actual.toHex())
        }
    }

    @Test
    fun aesGcmAndEnvelopeRoundTrip() {
        val salt = KloakCrypto.generateSaltHex(16)
        val kwk = KloakCrypto.deriveKeyWrappingKey("MasterTestPass99!", salt, iterations = 1000)
        val vaultKey = KloakCrypto.generateVaultKey()
        val wrapped = KloakCrypto.encryptAesGcmContainer(kwk, vaultKey)
        val unwrapped = KloakCrypto.decryptAesGcmContainer(kwk, wrapped)
        assertArrayEquals(vaultKey, unwrapped)

        val mac = KloakCrypto.generateLanIdentity("Mac", "desktop")
        val droid = KloakCrypto.generateLanIdentity("Pixel", "android")
        val ss1 = KloakCrypto.computeSharedSecret(mac.privateKeyBase64, droid.publicKeyBase64)
        val ss2 = KloakCrypto.computeSharedSecret(droid.privateKeyBase64, mac.publicKeyBase64)
        assertArrayEquals(ss1, ss2)

        val sessionKey = KloakCrypto.deriveSessionKey(ss1, mac.deviceId, droid.deviceId)
        val env = KloakCrypto.sealLanEnvelope(
            sessionKey,
            droid.deviceId,
            LanSyncInnerRequest(requestId = "r1", timestampMs = 1796000000000L, action = "ping")
        )
        val opened = KloakCrypto.openLanEnvelope<LanSyncInnerRequest>(sessionKey, env)
        assertEquals("ping", opened.action)
    }

    @Test
    fun bidirectionalMergeHonorsTimestampsAndTombstones() {
        val older = VaultItem(
            id = "i1",
            title = "GitHub",
            password = "old",
            urls = listOf("https://github.com"),
            updatedAt = "2026-12-06T10:00:00Z"
        )
        val newer = older.copy(password = "updatedOnAndroid", updatedAt = "2026-12-07T09:00:00.250Z")
        val purged = VaultItem(id = "i2", title = "Purged", trashed = true, updatedAt = "2026-12-06T08:00:00Z")
        val tombstone = DeletedTombstone(id = "i2", kind = "item", deletedAt = "2026-12-06T12:00:00Z")
        val refNow = VaultMerge.parseEpochMs("2026-12-07T12:00:00Z")

        val merged = VaultMerge.merge(
            localItems = listOf(older, purged),
            localFolders = listOf(VaultFolder("f1", "Work")),
            remoteItems = listOf(newer),
            remoteFolders = listOf(VaultFolder("f2", "Android")),
            tombstones = listOf(tombstone),
            nowMs = refNow
        )

        assertEquals(1, merged.items.size)
        assertEquals("updatedOnAndroid", merged.items[0].password)
        assertEquals(2, merged.folders.size)
        assertEquals(1, merged.stats.removedByTombstone)
    }

    @Test
    fun totpAndDomainMatchingWorkAccurately() {
        // RFC 6238 test secret ("12345678901234567890") -> 6-digit token "287082" at t=59s
        val res = TotpEngine.generate("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", nowEpochSeconds = 59L)
        assertNotNull(res)
        assertEquals("287082", res!!.token)

        val google = VaultItem(
            id = "g1",
            title = "Google",
            username = "me@gmail.com",
            password = "secret",
            urls = listOf("https://accounts.google.com"),
            favorite = true
        )
        assertTrue(DomainMatcher.scoreMatch("youtube.com", "com.google.android.youtube", google) >= 75)
    }
}
