package com.kloak.mobile.models

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

@Serializable
data class KdfParams(
    val algorithm: String = "PBKDF2-SHA256",
    val iterations: Int = 600_000,
    val salt: String,
    val memoryCost: Int? = null,
    val parallelism: Int? = null
)

@Serializable
data class EncryptedContainer(
    val iv: String,
    val ciphertext: String,
    val tag: String
)

@Serializable
data class VaultHeader(
    val kloakVersion: String = "1.0",
    val formatVersion: Int = 1,
    val kdf: KdfParams,
    val wrappedVaultKey: EncryptedContainer,
    val hardwareKey: JsonElement? = null,
    val createdAt: String
)

@Serializable
data class VaultFile(
    val header: VaultHeader,
    val encryptedPayload: EncryptedContainer
)

@Serializable
data class PasswordHistoryEntry(
    val password: String,
    val changedAt: String
)

@Serializable
data class CustomField(
    val id: String = "",
    val label: String = "",
    val value: String = "",
    val isHidden: Boolean = false
)

@Serializable
data class VaultItem(
    val id: String,
    val type: String = "login",
    val title: String,
    val username: String? = null,
    val password: String? = null,
    val urls: List<String> = emptyList(),
    val notes: String? = null,
    val totpSecret: String? = null,
    val usedRecoveryCodes: List<Int>? = null,
    val card: JsonElement? = null,
    val identity: JsonElement? = null,
    val oauth: JsonElement? = null,
    val alias: JsonElement? = null,
    val authenticatorDetails: JsonElement? = null,
    val sessionPolicy: JsonElement? = null,
    val customFields: List<CustomField>? = null,
    val folderId: String? = null,
    val tags: List<String> = emptyList(),
    val favorite: Boolean = false,
    val trashed: Boolean = false,
    val createdAt: String = "",
    val updatedAt: String = "",
    val passwordHistory: List<PasswordHistoryEntry>? = null,
    val importSource: String? = null
)

@Serializable
data class VaultFolder(
    val id: String,
    val name: String,
    val parentId: String? = null
)

@Serializable
data class VaultPayload(
    val version: Int = 1,
    val items: List<VaultItem> = emptyList(),
    val folders: List<VaultFolder> = emptyList(),
    val settings: JsonElement,
    val updatedAt: String
)

@Serializable
data class DeletedTombstone(
    val id: String,
    val kind: String = "item",
    val deletedAt: String
)

@Serializable
data class VaultMergeStats(
    val addedFromRemote: Int = 0,
    val updatedFromRemote: Int = 0,
    val keptLocal: Int = 0,
    val removedByTombstone: Int = 0
)

@Serializable
data class LanIdentity(
    val deviceId: String,
    val deviceName: String,
    val platform: String = "android",
    val publicKeyBase64: String,
    val privateKeyBase64: String
)

@Serializable
data class PairedMacRecord(
    val deviceId: String,
    val deviceName: String,
    val publicKeyBase64: String,
    val hosts: List<String>,
    val port: Int,
    val pairedAt: String,
    val lastSyncAt: String? = null
)

@Serializable
data class LanPairRequest(
    val deviceId: String,
    val deviceName: String,
    val platform: String = "android",
    val publicKeyBase64: String,
    val proofHmacBase64: String,
    val nonceBase64: String,
    val timestampMs: Long
)

@Serializable
data class LanPairAckPayload(
    val macDeviceId: String,
    val macName: String,
    val macPublicKeyBase64: String,
    val pairedAt: String
)

@Serializable
data class LanEncryptedEnvelope(
    val version: Int = 1,
    val senderDeviceId: String,
    val nonceBase64: String,
    val ciphertextBase64: String,
    val tagBase64: String
)

@Serializable
data class LanPairResponse(
    val status: String,
    val envelope: LanEncryptedEnvelope
)

@Serializable
data class LanSyncInnerRequest(
    val requestId: String,
    val timestampMs: Long,
    val action: String,
    val clientUpdatedAt: String? = null,
    val clientItems: List<VaultItem>? = null,
    val clientFolders: List<VaultFolder>? = null,
    val clientTombstones: List<DeletedTombstone>? = null,
    val clientUnlocked: Boolean? = null
)

@Serializable
data class LanSyncInnerResponse(
    val requestId: String,
    val timestampMs: Long,
    val macUnlocked: Boolean,
    val macDeviceId: String,
    val macName: String,
    val vaultFile: VaultFile? = null,
    val items: List<VaultItem>? = null,
    val folders: List<VaultFolder>? = null,
    val tombstones: List<DeletedTombstone>? = null,
    val vaultUpdatedAt: String? = null,
    val stats: VaultMergeStats? = null,
    val pendingMacUnlock: Boolean? = null
)
