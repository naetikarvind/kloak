package com.kloak.mobile.crypto

import com.kloak.mobile.models.*
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.nio.charset.StandardCharsets
import java.security.SecureRandom
import java.util.Base64
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

object KloakCrypto {
    val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private val secureRandom = SecureRandom()

    fun generateSaltHex(byteCount: Int = 16): String {
        val bytes = ByteArray(byteCount)
        secureRandom.nextBytes(bytes)
        return bytes.toHex()
    }

    fun generateVaultKey(): ByteArray {
        val key = ByteArray(32)
        secureRandom.nextBytes(key)
        return key
    }

    fun deriveKeyWrappingKey(password: String, saltHex: String, iterations: Int = 600_000): ByteArray {
        val salt = hexToBytes(saltHex)
        val spec = PBEKeySpec(password.toCharArray(), salt, iterations, 256)
        val factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
        return factory.generateSecret(spec).encoded
    }

    fun encryptAesGcmContainer(key: ByteArray, plaintext: ByteArray): EncryptedContainer {
        val iv = ByteArray(12)
        secureRandom.nextBytes(iv)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, iv))
        val output = cipher.doFinal(plaintext)
        val ctLen = output.size - 16
        val ct = output.copyOfRange(0, ctLen)
        val tag = output.copyOfRange(ctLen, output.size)
        return EncryptedContainer(
            iv = iv.toHex(),
            ciphertext = ct.toHex(),
            tag = tag.toHex()
        )
    }

    fun decryptAesGcmContainer(key: ByteArray, container: EncryptedContainer): ByteArray {
        val iv = hexToBytes(container.iv)
        val ct = hexToBytes(container.ciphertext)
        val tag = hexToBytes(container.tag)
        val combined = ByteArray(ct.size + tag.size)
        System.arraycopy(ct, 0, combined, 0, ct.size)
        System.arraycopy(tag, 0, combined, ct.size, tag.size)

        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, iv))
        return cipher.doFinal(combined)
    }

    // MARK: - X25519 + HKDF-SHA256 + AES-256-GCM LAN E2EE

    fun generateLanIdentity(deviceName: String, platform: String = "android"): LanIdentity {
        val priv = X25519.generatePrivateKey()
        val pub = X25519.publicFromPrivate(priv)
        return LanIdentity(
            deviceId = UUID.randomUUID().toString().lowercase(),
            deviceName = deviceName,
            platform = platform,
            publicKeyBase64 = Base64.getEncoder().encodeToString(pub),
            privateKeyBase64 = Base64.getEncoder().encodeToString(priv)
        )
    }

    fun computeSharedSecret(myPrivateKeyBase64: String, peerPublicKeyBase64: String): ByteArray {
        val priv = Base64.getDecoder().decode(myPrivateKeyBase64)
        val pub = Base64.getDecoder().decode(peerPublicKeyBase64)
        require(priv.size == 32 && pub.size == 32) { "X25519 keys must be 32 raw bytes" }
        val secret = X25519.scalarMult(priv, pub)
        if (secret.all { it == 0.toByte() }) {
            throw SecurityException("Rejected low-order X25519 key")
        }
        return secret
    }

    fun hkdfSha256(ikm: ByteArray, salt: ByteArray, info: ByteArray, length: Int = 32): ByteArray {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(salt, "HmacSHA256"))
        val prk = mac.doFinal(ikm)

        val result = ByteArray(length)
        var t = ByteArray(0)
        var copied = 0
        var counter = 1
        while (copied < length) {
            val stepMac = Mac.getInstance("HmacSHA256")
            stepMac.init(SecretKeySpec(prk, "HmacSHA256"))
            stepMac.update(t)
            stepMac.update(info)
            stepMac.update(counter.toByte())
            t = stepMac.doFinal()
            val toCopy = minOf(t.size, length - copied)
            System.arraycopy(t, 0, result, copied, toCopy)
            copied += toCopy
            counter++
        }
        return result
    }

    fun derivePairingKey(
        sharedSecret: ByteArray,
        pairingCode: String,
        macDeviceId: String,
        clientDeviceId: String
    ): ByteArray {
        return hkdfSha256(
            ikm = sharedSecret,
            salt = "kloak-pair-v1".toByteArray(StandardCharsets.UTF_8),
            info = "pair:$pairingCode:$macDeviceId:$clientDeviceId".toByteArray(StandardCharsets.UTF_8),
            length = 32
        )
    }

    fun deriveSessionKey(
        sharedSecret: ByteArray,
        macDeviceId: String,
        clientDeviceId: String
    ): ByteArray {
        return hkdfSha256(
            ikm = sharedSecret,
            salt = "kloak-lan-sync-v1".toByteArray(StandardCharsets.UTF_8),
            info = "session:$macDeviceId:$clientDeviceId".toByteArray(StandardCharsets.UTF_8),
            length = 32
        )
    }

    fun computePairingProofHmac(
        pairingKey: ByteArray,
        macDeviceId: String,
        clientDeviceId: String,
        nonceBase64: String,
        timestampMs: Long
    ): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(pairingKey, "HmacSHA256"))
        val msg = "$macDeviceId:$clientDeviceId:$nonceBase64:$timestampMs".toByteArray(StandardCharsets.UTF_8)
        return Base64.getEncoder().encodeToString(mac.doFinal(msg))
    }

    inline fun <reified T> sealLanEnvelope(key: ByteArray, senderDeviceId: String, payload: T): LanEncryptedEnvelope {
        val raw = json.encodeToString(payload).toByteArray(StandardCharsets.UTF_8)
        return sealRawEnvelope(key, senderDeviceId, raw)
    }

    fun sealRawEnvelope(key: ByteArray, senderDeviceId: String, plaintext: ByteArray): LanEncryptedEnvelope {
        val nonce = ByteArray(12)
        secureRandom.nextBytes(nonce)
        val aad = "kloak-lan-v1:$senderDeviceId".toByteArray(StandardCharsets.UTF_8)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, nonce))
        cipher.updateAAD(aad)
        val output = cipher.doFinal(plaintext)
        val ctLen = output.size - 16
        return LanEncryptedEnvelope(
            version = 1,
            senderDeviceId = senderDeviceId,
            nonceBase64 = Base64.getEncoder().encodeToString(nonce),
            ciphertextBase64 = Base64.getEncoder().encodeToString(output.copyOfRange(0, ctLen)),
            tagBase64 = Base64.getEncoder().encodeToString(output.copyOfRange(ctLen, output.size))
        )
    }

    inline fun <reified T> openLanEnvelope(key: ByteArray, envelope: LanEncryptedEnvelope): T {
        val raw = openRawEnvelope(key, envelope)
        return json.decodeFromString(raw.toString(StandardCharsets.UTF_8))
    }

    fun openRawEnvelope(key: ByteArray, envelope: LanEncryptedEnvelope): ByteArray {
        require(envelope.version == 1) { "Unsupported LAN envelope version: ${envelope.version}" }
        val decoder = Base64.getDecoder()
        val nonce = decoder.decode(envelope.nonceBase64)
        val ct = decoder.decode(envelope.ciphertextBase64)
        val tag = decoder.decode(envelope.tagBase64)
        val combined = ByteArray(ct.size + tag.size)
        System.arraycopy(ct, 0, combined, 0, ct.size)
        System.arraycopy(tag, 0, combined, ct.size, tag.size)

        val aad = "kloak-lan-v1:${envelope.senderDeviceId}".toByteArray(StandardCharsets.UTF_8)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, nonce))
        cipher.updateAAD(aad)
        return cipher.doFinal(combined)
    }

    fun randomNonceBase64(): String {
        val bytes = ByteArray(12)
        secureRandom.nextBytes(bytes)
        return Base64.getEncoder().encodeToString(bytes)
    }

    fun ByteArray.toHex(): String = joinToString("") { "%02x".format(it) }

    fun hexToBytes(hex: String): ByteArray {
        val clean = hex.trim()
        val out = ByteArray(clean.length / 2)
        for (i in out.indices) {
            out[i] = clean.substring(i * 2, i * 2 + 2).toInt(16).toByte()
        }
        return out
    }
}
