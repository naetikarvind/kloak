package com.kloak.mobile.data

import android.content.Context
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import com.kloak.mobile.crypto.KloakCrypto
import com.kloak.mobile.models.*
import com.kloak.mobile.sync.VaultMerge
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import java.io.File
import java.security.KeyStore
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

@Serializable
data class MobileSyncMetadata(
    val hasPendingChanges: Boolean = false,
    val lastSyncAt: String? = null,
    val lastSyncSummary: String? = null,
    val biometricsEnabled: Boolean = true
)

class VaultStorage(context: Context) {
    private val appContext = context.applicationContext
    private val rootDir = File(appContext.filesDir, "kloak").apply { mkdirs() }
    private val vaultFile = File(rootDir, "vault.kloak")
    private val identityFile = File(rootDir, "lan-identity.json")
    private val pairedMacFile = File(rootDir, "paired-mac.json")
    private val tombstonesFile = File(rootDir, "sync-tombstones.json")
    private val metadataFile = File(rootDir, "sync-meta.json")
    private val prefs = appContext.getSharedPreferences("kloak_keystore_wrap", Context.MODE_PRIVATE)

    companion object {
        private const val KEYSTORE_ALIAS = "com.kloak.mobile.biometric_wrapper"
        private const val PREF_WRAPPED_KEY = "wrapped_vault_key_v1"
        private const val PREF_WRAPPED_IV = "wrapped_vault_key_iv_v1"
    }

    fun hasVaultFile(): Boolean = vaultFile.exists()

    fun loadVaultFile(): VaultFile? = synchronized(this) {
        if (!vaultFile.exists()) return null
        return runCatching {
            KloakCrypto.json.decodeFromString<VaultFile>(vaultFile.readText())
        }.getOrNull()
    }

    fun saveVaultFile(file: VaultFile) = synchronized(this) {
        val tmp = File(rootDir, "vault.kloak.tmp")
        tmp.writeText(KloakCrypto.json.encodeToString(file))
        tmp.renameTo(vaultFile)
    }

    fun loadOrCreateIdentity(): LanIdentity = synchronized(this) {
        if (identityFile.exists()) {
            runCatching { KloakCrypto.json.decodeFromString<LanIdentity>(identityFile.readText()) }.getOrNull()
                ?.takeIf { it.deviceId.isNotEmpty() }
                ?.let { return it }
        }
        val name = Build.MODEL?.takeIf { it.isNotBlank() } ?: "Android Device"
        val created = KloakCrypto.generateLanIdentity(name, "android")
        identityFile.writeText(KloakCrypto.json.encodeToString(created))
        return created
    }

    fun loadPairedMac(): PairedMacRecord? = synchronized(this) {
        if (!pairedMacFile.exists()) return null
        return runCatching {
            KloakCrypto.json.decodeFromString<PairedMacRecord>(pairedMacFile.readText())
        }.getOrNull()
    }

    fun savePairedMac(record: PairedMacRecord?) = synchronized(this) {
        if (record == null) {
            pairedMacFile.delete()
        } else {
            pairedMacFile.writeText(KloakCrypto.json.encodeToString(record))
        }
    }

    fun loadTombstones(): List<DeletedTombstone> = synchronized(this) {
        if (!tombstonesFile.exists()) return emptyList()
        val parsed = runCatching {
            KloakCrypto.json.decodeFromString<List<DeletedTombstone>>(tombstonesFile.readText())
        }.getOrDefault(emptyList())
        return VaultMerge.normalizeTombstones(parsed)
    }

    fun saveTombstones(list: List<DeletedTombstone>) = synchronized(this) {
        val clean = VaultMerge.normalizeTombstones(list)
        tombstonesFile.writeText(KloakCrypto.json.encodeToString(clean))
    }

    fun loadMetadata(): MobileSyncMetadata = synchronized(this) {
        if (!metadataFile.exists()) return MobileSyncMetadata()
        return runCatching {
            KloakCrypto.json.decodeFromString<MobileSyncMetadata>(metadataFile.readText())
        }.getOrDefault(MobileSyncMetadata())
    }

    fun saveMetadata(meta: MobileSyncMetadata) = synchronized(this) {
        metadataFile.writeText(KloakCrypto.json.encodeToString(meta))
    }

    // MARK: - Android Keystore Wrapped Offline Biometric Session

    fun hasBiometricKeyStored(): Boolean {
        return prefs.contains(PREF_WRAPPED_KEY) && prefs.contains(PREF_WRAPPED_IV) && hasVaultFile()
    }

    fun storeBiometricVaultKey(vaultKey: ByteArray): Boolean {
        return runCatching {
            val ksKey = getOrCreateKeystoreSecretKey()
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, ksKey)
            val wrapped = cipher.doFinal(vaultKey)
            prefs.edit()
                .putString(PREF_WRAPPED_KEY, Base64.getEncoder().encodeToString(wrapped))
                .putString(PREF_WRAPPED_IV, Base64.getEncoder().encodeToString(cipher.iv))
                .apply()
            true
        }.getOrDefault(false)
    }

    fun loadBiometricVaultKey(): ByteArray? {
        val wrappedB64 = prefs.getString(PREF_WRAPPED_KEY, null) ?: return null
        val ivB64 = prefs.getString(PREF_WRAPPED_IV, null) ?: return null
        return runCatching {
            val ksKey = getOrCreateKeystoreSecretKey()
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            val spec = GCMParameterSpec(128, Base64.getDecoder().decode(ivB64))
            cipher.init(Cipher.DECRYPT_MODE, ksKey, spec)
            cipher.doFinal(Base64.getDecoder().decode(wrappedB64))
        }.getOrNull()
    }

    fun clearBiometricVaultKey() {
        prefs.edit().remove(PREF_WRAPPED_KEY).remove(PREF_WRAPPED_IV).apply()
    }

    private fun getOrCreateKeystoreSecretKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(KEYSTORE_ALIAS, null) as? SecretKey)?.let { return it }
        val keyGen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        keyGen.init(
            KeyGenParameterSpec.Builder(
                KEYSTORE_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return keyGen.generateKey()
    }
}
