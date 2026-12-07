package com.kloak.mobile.crypto

import java.math.BigInteger
import java.security.SecureRandom

/**
 * Pure Kotlin RFC 7748 Curve25519 (X25519) key agreement using raw 32-byte little-endian
 * keys — works across all Android API levels (26+) and produces byte-identical shared secrets
 * with Apple CryptoKit and Node.js crypto.
 */
object X25519 {
    private val P: BigInteger = BigInteger.ONE.shiftLeft(255).subtract(BigInteger.valueOf(19))
    private val A24: BigInteger = BigInteger.valueOf(121665)
    private val BASE_U: ByteArray = ByteArray(32).apply { this[0] = 9 }
    private val random = SecureRandom()

    fun generatePrivateKey(): ByteArray {
        val priv = ByteArray(32)
        random.nextBytes(priv)
        clampScalar(priv)
        return priv
    }

    fun publicFromPrivate(privateKey: ByteArray): ByteArray {
        require(privateKey.size == 32) { "X25519 private key must be 32 bytes" }
        return scalarMult(privateKey, BASE_U)
    }

    fun scalarMult(scalarBytes: ByteArray, uBytes: ByteArray): ByteArray {
        require(scalarBytes.size == 32 && uBytes.size == 32) { "X25519 inputs must be 32 bytes" }
        val kBytes = scalarBytes.copyOf()
        clampScalar(kBytes)
        val uClean = uBytes.copyOf()
        uClean[31] = (uClean[31].toInt() and 0x7F).toByte()

        val u = decodeLittleEndian(uClean).mod(P)
        var x1 = u
        var x2 = BigInteger.ONE
        var z2 = BigInteger.ZERO
        var x3 = u
        var z3 = BigInteger.ONE
        var swap = 0

        for (t in 254 downTo 0) {
            val kt = (kBytes[t ushr 3].toInt() ushr (t and 7)) and 1
            swap = swap xor kt
            if (swap != 0) {
                val tx = x2; x2 = x3; x3 = tx
                val tz = z2; z2 = z3; z3 = tz
            }
            swap = kt

            val a = add(x2, z2)
            val aa = square(a)
            val b = sub(x2, z2)
            val bb = square(b)
            val e = sub(aa, bb)
            val c = add(x3, z3)
            val d = sub(x3, z3)
            val da = mul(d, a)
            val cb = mul(c, b)
            x3 = square(add(da, cb))
            z3 = mul(x1, square(sub(da, cb)))
            x2 = mul(aa, bb)
            z2 = mul(e, add(aa, mul(A24, e)))
        }

        if (swap != 0) {
            val tx = x2; x2 = x3; x3 = tx
            val tz = z2; z2 = z3; z3 = tz
        }

        val z2Inv = z2.modPow(P.subtract(BigInteger.TWO), P)
        val result = mul(x2, z2Inv)
        return encodeLittleEndian(result)
    }

    private fun clampScalar(k: ByteArray) {
        k[0] = (k[0].toInt() and 248).toByte()
        k[31] = (k[31].toInt() and 127).toByte()
        k[31] = (k[31].toInt() or 64).toByte()
    }

    private fun add(a: BigInteger, b: BigInteger): BigInteger = a.add(b).mod(P)
    private fun sub(a: BigInteger, b: BigInteger): BigInteger = a.subtract(b).mod(P)
    private fun mul(a: BigInteger, b: BigInteger): BigInteger = a.multiply(b).mod(P)
    private fun square(a: BigInteger): BigInteger = a.multiply(a).mod(P)

    private fun decodeLittleEndian(bytes: ByteArray): BigInteger {
        val be = ByteArray(bytes.size)
        for (i in bytes.indices) {
            be[bytes.size - 1 - i] = bytes[i]
        }
        return BigInteger(1, be)
    }

    private fun encodeLittleEndian(v: BigInteger): ByteArray {
        val modV = v.mod(P)
        val be = modV.toByteArray()
        val out = ByteArray(32)
        val srcStart = if (be.size > 32 && be[0] == 0.toByte()) 1 else 0
        val len = minOf(32, be.size - srcStart)
        for (i in 0 until len) {
            out[i] = be[be.size - 1 - i]
        }
        return out
    }
}
