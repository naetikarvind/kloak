package com.kloak.mobile.crypto

import java.net.URI
import java.nio.ByteBuffer
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import kotlin.math.pow

data class TotpResult(
    val token: String,
    val secondsRemaining: Int,
    val period: Int
)

object TotpEngine {
    private const val BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

    fun generate(secretInput: String, nowEpochSeconds: Long = System.currentTimeMillis() / 1000L): TotpResult? {
        var secret = secretInput.trim()
        var period = 30
        var digits = 6

        if (secret.lowercase().startsWith("otpauth://") || secret.contains("secret=")) {
            runCatching {
                val uri = URI(secret)
                val params = (uri.rawQuery ?: "").split("&").mapNotNull { part ->
                    val kv = part.split("=", limit = 2)
                    if (kv.size == 2) kv[0].lowercase() to kv[1] else null
                }.toMap()
                params["secret"]?.let { secret = it }
                params["period"]?.toIntOrNull()?.takeIf { it > 0 }?.let { period = it }
                params["digits"]?.toIntOrNull()?.takeIf { it in 6..8 }?.let { digits = it }
            }
        }

        val keyBytes = decodeBase32(secret) ?: return null
        val step = nowEpochSeconds / period
        val remaining = period - (nowEpochSeconds % period).toInt()
        val timeBytes = ByteBuffer.allocate(8).putLong(step).array()

        val mac = Mac.getInstance("HmacSHA1")
        mac.init(SecretKeySpec(keyBytes, "HmacSHA1"))
        val hash = mac.doFinal(timeBytes)

        val offset = hash.last().toInt() and 0x0F
        val binary = ((hash[offset].toInt() and 0x7F) shl 24) or
            ((hash[offset + 1].toInt() and 0xFF) shl 16) or
            ((hash[offset + 2].toInt() and 0xFF) shl 8) or
            (hash[offset + 3].toInt() and 0xFF)

        val mod = 10.0.pow(digits.toDouble()).toInt()
        val otp = (binary % mod).toString().padStart(digits, '0')
        return TotpResult(token = otp, secondsRemaining = remaining, period = period)
    }

    fun decodeBase32(input: String): ByteArray? {
        val cleaned = input.uppercase().replace(Regex("[^A-Z2-7]"), "")
        if (cleaned.isEmpty()) return null
        val out = ArrayList<Byte>()
        var buffer = 0
        var bitsLeft = 0
        for (ch in cleaned) {
            val idx = BASE32_ALPHABET.indexOf(ch)
            if (idx < 0) return null
            buffer = (buffer shl 5) or idx
            bitsLeft += 5
            if (bitsLeft >= 8) {
                out.add(((buffer shr (bitsLeft - 8)) and 0xFF).toByte())
                bitsLeft -= 8
            }
        }
        return out.toByteArray()
    }
}
