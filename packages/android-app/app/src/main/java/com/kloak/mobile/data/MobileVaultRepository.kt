package com.kloak.mobile.data

import android.content.Context
import com.kloak.mobile.crypto.KloakCrypto
import com.kloak.mobile.models.*
import com.kloak.mobile.sync.VaultMerge
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.util.UUID

data class VaultUiState(
    val hasVault: Boolean = false,
    val isUnlocked: Boolean = false,
    val items: List<VaultItem> = emptyList(),
    val folders: List<VaultFolder> = emptyList(),
    val metadata: MobileSyncMetadata = MobileSyncMetadata(),
    val error: String? = null
)

class MobileVaultRepository private constructor(context: Context) {
    private val storage = VaultStorage(context)
    private val _state = MutableStateFlow(
        VaultUiState(
            hasVault = storage.hasVaultFile(),
            metadata = storage.loadMetadata()
        )
    )
    val state: StateFlow<VaultUiState> = _state.asStateFlow()

    @Volatile
    private var vaultKey: ByteArray? = null
    @Volatile
    private var cachedHeader: VaultHeader? = null
    @Volatile
    private var cachedSettings: JsonElement = defaultSettingsJson()

    companion object {
        @Volatile
        private var INSTANCE: MobileVaultRepository? = null

        fun getInstance(context: Context): MobileVaultRepository {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: MobileVaultRepository(context.applicationContext).also { INSTANCE = it }
            }
        }

        private fun defaultSettingsJson(): JsonElement = buildJsonObject {
            put("autoLockMinutes", 5)
            put("clearClipboardSeconds", 30)
            put("biometricsEnabled", true)
            put("defaultPasswordLength", 20)
        }
    }

    fun getStorage(): VaultStorage = storage

    fun hasBiometricKeyAvailable(): Boolean {
        return storage.loadMetadata().biometricsEnabled && storage.hasBiometricKeyStored()
    }

    suspend fun createLocalVault(masterPassword: String, enableBiometrics: Boolean = true): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(masterPassword.length >= 8) { "Master password must be at least 8 characters." }
                val saltHex = KloakCrypto.generateSaltHex(16)
                val newKey = KloakCrypto.generateVaultKey()
                val kwk = KloakCrypto.deriveKeyWrappingKey(masterPassword, saltHex, 600_000)
                val wrapped = KloakCrypto.encryptAesGcmContainer(kwk, newKey)
                val now = VaultMerge.nowIso()
                val header = VaultHeader(
                    kloakVersion = "1.2.1",
                    formatVersion = 1,
                    kdf = KdfParams(algorithm = "PBKDF2-SHA256", iterations = 600_000, salt = saltHex),
                    wrappedVaultKey = wrapped,
                    createdAt = now
                )
                val initialFolders = listOf(
                    VaultFolder("f_work", "Work"),
                    VaultFolder("f_personal", "Personal")
                )
                val settings = defaultSettingsJson()
                val payload = VaultPayload(1, emptyList(), initialFolders, settings, now)
                val encPayload = KloakCrypto.encryptAesGcmContainer(
                    newKey,
                    KloakCrypto.json.encodeToString(payload).toByteArray()
                )
                storage.saveVaultFile(VaultFile(header, encPayload))
                if (enableBiometrics) storage.storeBiometricVaultKey(newKey) else storage.clearBiometricVaultKey()

                val meta = storage.loadMetadata().copy(biometricsEnabled = enableBiometrics, hasPendingChanges = false)
                storage.saveMetadata(meta)

                vaultKey = newKey
                cachedHeader = header
                cachedSettings = settings
                _state.value = VaultUiState(
                    hasVault = true,
                    isUnlocked = true,
                    items = emptyList(),
                    folders = initialFolders,
                    metadata = meta
                )
            }
        }

    suspend fun unlock(masterPassword: String): Boolean = withContext(Dispatchers.IO) {
        val vaultFile = storage.loadVaultFile()
        if (vaultFile == null) {
            _state.value = _state.value.copy(error = "No synced vault yet. Pair with Kloak Mac on Wi-Fi first.")
            return@withContext false
        }
        val decoded = runCatching {
            val kwk = KloakCrypto.deriveKeyWrappingKey(
                masterPassword,
                vaultFile.header.kdf.salt,
                vaultFile.header.kdf.iterations
            )
            val unwrappedKey = KloakCrypto.decryptAesGcmContainer(kwk, vaultFile.header.wrappedVaultKey)
            val payloadBytes = KloakCrypto.decryptAesGcmContainer(unwrappedKey, vaultFile.encryptedPayload)
            val payload = KloakCrypto.json.decodeFromString<VaultPayload>(payloadBytes.decodeToString())
            unwrappedKey to payload
        }.getOrNull()

        if (decoded == null) {
            _state.value = _state.value.copy(error = "Incorrect master password.")
            return@withContext false
        }

        val (unwrappedKey, payload) = decoded
        vaultKey = unwrappedKey
        cachedHeader = vaultFile.header
        cachedSettings = payload.settings

        val meta = storage.loadMetadata()
        if (meta.biometricsEnabled) {
            storage.storeBiometricVaultKey(unwrappedKey)
        }
        _state.value = VaultUiState(
            hasVault = true,
            isUnlocked = true,
            items = payload.items,
            folders = payload.folders,
            metadata = meta,
            error = null
        )
        true
    }

    suspend fun unlockWithBiometricKey(): Boolean = withContext(Dispatchers.IO) {
        val vaultFile = storage.loadVaultFile() ?: return@withContext false
        val key = storage.loadBiometricVaultKey() ?: run {
            _state.value = _state.value.copy(error = "Biometric key unavailable. Enter master password.")
            return@withContext false
        }

        val payload = runCatching {
            val plain = KloakCrypto.decryptAesGcmContainer(key, vaultFile.encryptedPayload)
            KloakCrypto.json.decodeFromString<VaultPayload>(plain.decodeToString())
        }.getOrNull() ?: run {
            _state.value = _state.value.copy(error = "Stored biometric session invalid. Enter master password.")
            return@withContext false
        }

        vaultKey = key
        cachedHeader = vaultFile.header
        cachedSettings = payload.settings
        _state.value = VaultUiState(
            hasVault = true,
            isUnlocked = true,
            items = payload.items,
            folders = payload.folders,
            metadata = storage.loadMetadata(),
            error = null
        )
        true
    }

    fun lock() {
        vaultKey?.fill(0)
        vaultKey = null
        _state.value = _state.value.copy(isUnlocked = false, items = emptyList(), folders = emptyList(), error = null)
    }

    fun setBiometricsEnabled(enabled: Boolean) {
        val meta = storage.loadMetadata().copy(biometricsEnabled = enabled)
        storage.saveMetadata(meta)
        val currentKey = vaultKey
        if (enabled && currentKey != null) {
            storage.storeBiometricVaultKey(currentKey)
        } else if (!enabled) {
            storage.clearBiometricVaultKey()
        }
        _state.value = _state.value.copy(metadata = meta)
    }

    fun saveItem(item: VaultItem) {
        if (!_state.value.isUnlocked) return
        val updated = item.copy(updatedAt = VaultMerge.nowIso())
        val current = _state.value.items.toMutableList()
        val idx = current.indexOfFirst { it.id == updated.id }
        if (idx >= 0) current[idx] = updated else current.add(0, updated)
        persistVaultChanges(current, _state.value.folders)
    }

    fun upsertCapturedCredential(title: String, username: String?, password: String?, url: String?) {
        if (!_state.value.isUnlocked) return
        val now = VaultMerge.nowIso()
        val urls = listOfNotNull(url?.takeIf { it.isNotBlank() })
        val existingIdx = _state.value.items.indexOfFirst { item ->
            !item.trashed &&
                item.username.equals(username, ignoreCase = true) &&
                (urls.isEmpty() || item.urls.any { it.contains(url ?: "", ignoreCase = true) })
        }
        val next = if (existingIdx >= 0) {
            _state.value.items[existingIdx].copy(
                password = password ?: _state.value.items[existingIdx].password,
                updatedAt = now
            )
        } else {
            VaultItem(
                id = UUID.randomUUID().toString().lowercase(),
                type = "login",
                title = title.ifBlank { "Saved Login" },
                username = username,
                password = password,
                urls = urls,
                tags = listOf("Android AutoFill"),
                createdAt = now,
                updatedAt = now
            )
        }
        saveItem(next)
    }

    fun moveToTrash(id: String) {
        if (!_state.value.isUnlocked) return
        val next = _state.value.items.map {
            if (it.id == id) it.copy(trashed = true, updatedAt = VaultMerge.nowIso()) else it
        }
        persistVaultChanges(next, _state.value.folders)
    }

    fun restoreItem(id: String) {
        if (!_state.value.isUnlocked) return
        val next = _state.value.items.map {
            if (it.id == id) it.copy(trashed = false, updatedAt = VaultMerge.nowIso()) else it
        }
        persistVaultChanges(next, _state.value.folders)
    }

    fun deletePermanently(id: String) {
        if (!_state.value.isUnlocked) return
        val tombstones = storage.loadTombstones().toMutableList()
        tombstones.add(DeletedTombstone(id = id, kind = "item", deletedAt = VaultMerge.nowIso()))
        storage.saveTombstones(tombstones)
        val next = _state.value.items.filterNot { it.id == id }
        persistVaultChanges(next, _state.value.folders)
    }

    private fun persistVaultChanges(items: List<VaultItem>, folders: List<VaultFolder>) {
        val key = vaultKey ?: return
        val header = cachedHeader ?: storage.loadVaultFile()?.header ?: return
        val payload = VaultPayload(1, items, folders, cachedSettings, VaultMerge.nowIso())
        val enc = KloakCrypto.encryptAesGcmContainer(
            key,
            KloakCrypto.json.encodeToString(payload).toByteArray()
        )
        storage.saveVaultFile(VaultFile(header, enc))
        val meta = storage.loadMetadata().copy(hasPendingChanges = true)
        storage.saveMetadata(meta)
        _state.value = _state.value.copy(hasVault = true, items = items, folders = folders, metadata = meta)
    }

    fun applySyncResponse(response: LanSyncInnerResponse) {
        response.tombstones?.let {
            storage.saveTombstones(storage.loadTombstones() + it)
        }
        var meta = storage.loadMetadata()
        var currentItems = _state.value.items
        var currentFolders = _state.value.folders

        if (response.macUnlocked && response.items != null && response.folders != null) {
            if (_state.value.isUnlocked) {
                val merged = VaultMerge.merge(
                    localItems = currentItems,
                    localFolders = currentFolders,
                    remoteItems = response.items,
                    remoteFolders = response.folders,
                    tombstones = storage.loadTombstones()
                )
                currentItems = merged.items
                currentFolders = merged.folders
                response.vaultFile?.let {
                    cachedHeader = it.header
                    storage.saveVaultFile(it)
                }
                val key = vaultKey
                val header = cachedHeader
                if (key != null && header != null) {
                    val payload = VaultPayload(1, currentItems, currentFolders, cachedSettings, VaultMerge.nowIso())
                    val enc = KloakCrypto.encryptAesGcmContainer(key, KloakCrypto.json.encodeToString(payload).toByteArray())
                    storage.saveVaultFile(VaultFile(header, enc))
                }
                meta = meta.copy(hasPendingChanges = false)
            } else if (response.vaultFile != null) {
                storage.saveVaultFile(response.vaultFile)
                meta = meta.copy(hasPendingChanges = false)
            }
        } else if (response.vaultFile != null) {
            if (!(_state.value.isUnlocked && meta.hasPendingChanges)) {
                storage.saveVaultFile(response.vaultFile)
                val key = vaultKey
                if (key != null) {
                    runCatching {
                        val plain = KloakCrypto.decryptAesGcmContainer(key, response.vaultFile.encryptedPayload)
                        KloakCrypto.json.decodeFromString<VaultPayload>(plain.decodeToString())
                    }.getOrNull()?.let { decoded ->
                        cachedHeader = response.vaultFile.header
                        cachedSettings = decoded.settings
                        currentItems = decoded.items
                        currentFolders = decoded.folders
                    }
                }
            }
        }

        val summary = if (response.pendingMacUnlock == true) {
            "Pulled vault — unlock Kloak on ${response.macName} to upload mobile changes"
        } else {
            meta = meta.copy(hasPendingChanges = false)
            "Synced with ${response.macName}"
        }
        meta = meta.copy(lastSyncAt = VaultMerge.nowIso(), lastSyncSummary = summary)
        storage.saveMetadata(meta)
        _state.value = _state.value.copy(
            hasVault = storage.hasVaultFile(),
            items = currentItems,
            folders = currentFolders,
            metadata = meta,
            error = null
        )
    }
}
