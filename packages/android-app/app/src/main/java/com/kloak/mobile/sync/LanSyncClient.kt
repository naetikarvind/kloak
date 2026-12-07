package com.kloak.mobile.sync

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import com.kloak.mobile.crypto.KloakCrypto
import com.kloak.mobile.data.MobileVaultRepository
import com.kloak.mobile.models.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLDecoder
import java.util.UUID

data class DiscoveredMacHost(
    val serviceName: String,
    val host: String?,
    val port: Int
)

data class LanSyncUiState(
    val pairedMac: PairedMacRecord? = null,
    val discoveredMacs: List<DiscoveredMacHost> = emptyList(),
    val isSyncing: Boolean = false,
    val statusMessage: String? = null,
    val errorMessage: String? = null
)

class LanSyncClient private constructor(context: Context) {
    private val appContext = context.applicationContext
    private val repo = MobileVaultRepository.getInstance(appContext)
    private val storage = repo.getStorage()
    private val identity = storage.loadOrCreateIdentity()
    private val nsdManager = appContext.getSystemService(Context.NSD_SERVICE) as? NsdManager

    private val _state = MutableStateFlow(LanSyncUiState(pairedMac = storage.loadPairedMac()))
    val state: StateFlow<LanSyncUiState> = _state.asStateFlow()

    private var discoveryListener: NsdManager.DiscoveryListener? = null

    companion object {
        const val SERVICE_TYPE = "_kloak-sync._tcp."

        @Volatile
        private var INSTANCE: LanSyncClient? = null

        fun getInstance(context: Context): LanSyncClient {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: LanSyncClient(context.applicationContext).also { INSTANCE = it }
            }
        }
    }

    fun startDiscovery() {
        if (discoveryListener != null || nsdManager == null) return
        val manager = nsdManager ?: return
        val listener = object : NsdManager.DiscoveryListener {
            override fun onDiscoveryStarted(regType: String) {}
            override fun onDiscoveryStopped(serviceType: String) {}
            override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) {
                discoveryListener = null
            }
            override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {}

            override fun onServiceFound(serviceInfo: NsdServiceInfo) {
                @Suppress("DEPRECATION")
                manager.resolveService(serviceInfo, object : NsdManager.ResolveListener {
                    override fun onResolveFailed(info: NsdServiceInfo, errorCode: Int) {}
                    override fun onServiceResolved(info: NsdServiceInfo) {
                        @Suppress("DEPRECATION")
                        val hostAddr = info.host?.hostAddress
                        val discovered = DiscoveredMacHost(
                            serviceName = info.serviceName,
                            host = hostAddr,
                            port = info.port
                        )
                        val next = (_state.value.discoveredMacs.filterNot { it.serviceName == discovered.serviceName } + discovered)
                        _state.value = _state.value.copy(discoveredMacs = next)
                    }
                })
            }

            override fun onServiceLost(serviceInfo: NsdServiceInfo) {
                _state.value = _state.value.copy(
                    discoveredMacs = _state.value.discoveredMacs.filterNot { it.serviceName == serviceInfo.serviceName }
                )
            }
        }
        discoveryListener = listener
        runCatching {
            manager.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, listener)
        }
    }

    fun stopDiscovery() {
        discoveryListener?.let { listener ->
            runCatching { nsdManager?.stopServiceDiscovery(listener) }
        }
        discoveryListener = null
    }

    fun unpair() {
        storage.savePairedMac(null)
        _state.value = _state.value.copy(pairedMac = null, statusMessage = "Unpaired from Mac", errorMessage = null)
    }

    suspend fun pairWithUriString(rawUri: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val trimmed = rawUri.trim()
            require(trimmed.startsWith("kloak-pair://")) { "Invalid kloak-pair URI" }
            val queryPart = trimmed.substringAfter("?", "")
            val params = queryPart.split("&").mapNotNull { kv ->
                val parts = kv.split("=", limit = 2)
                if (parts.size == 2) {
                    URLDecoder.decode(parts[0], "UTF-8") to URLDecoder.decode(parts[1], "UTF-8")
                } else null
            }.toMap()

            val hosts = params["hosts"].orEmpty().split(",").map { it.trim() }.filter { it.isNotEmpty() }
            val port = params["port"]?.toIntOrNull() ?: error("Missing port")
            val macDeviceId = params["deviceId"]?.takeIf { it.isNotEmpty() } ?: error("Missing deviceId")
            val macPubKey = params["pk"]?.takeIf { it.isNotEmpty() } ?: error("Missing public key")
            val code = params["code"]?.takeIf { it.isNotEmpty() } ?: error("Missing pairing code")
            val macName = params["name"]?.takeIf { it.isNotEmpty() } ?: "Kloak Mac"

            pair(hosts, port, macDeviceId, macName, macPubKey, code).getOrThrow()
        }.onFailure { err ->
            _state.value = _state.value.copy(isSyncing = false, errorMessage = err.message ?: "Pairing failed")
        }
    }

    suspend fun pair(
        hosts: List<String>,
        port: Int,
        macDeviceId: String,
        macName: String,
        macPublicKeyBase64: String,
        pairingCode: String
    ): Result<Unit> = withContext(Dispatchers.IO) {
        _state.value = _state.value.copy(isSyncing = true, errorMessage = null)
        runCatching {
            val sharedSecret = KloakCrypto.computeSharedSecret(identity.privateKeyBase64, macPublicKeyBase64)
            val pairingKey = KloakCrypto.derivePairingKey(sharedSecret, pairingCode.trim(), macDeviceId, identity.deviceId)
            val nonceB64 = KloakCrypto.randomNonceBase64()
            val ts = System.currentTimeMillis()
            val proof = KloakCrypto.computePairingProofHmac(pairingKey, macDeviceId, identity.deviceId, nonceB64, ts)

            val pairReq = LanPairRequest(
                deviceId = identity.deviceId,
                deviceName = identity.deviceName,
                platform = "android",
                publicKeyBase64 = identity.publicKeyBase64,
                proofHmacBase64 = proof,
                nonceBase64 = nonceB64,
                timestampMs = ts
            )
            val reqJson = KloakCrypto.json.encodeToString(pairReq)
            val (respRaw, usedHost) = postToReachableHost(hosts, port, "/lan/v1/pair", reqJson)
            val pairResp = KloakCrypto.json.decodeFromString<LanPairResponse>(respRaw)
            val ack = KloakCrypto.openLanEnvelope<LanPairAckPayload>(pairingKey, pairResp.envelope)

            val orderedHosts = (listOf(usedHost) + hosts.filter { it != usedHost }).distinct()
            val record = PairedMacRecord(
                deviceId = ack.macDeviceId,
                deviceName = ack.macName.ifBlank { macName },
                publicKeyBase64 = ack.macPublicKeyBase64,
                hosts = orderedHosts,
                port = port,
                pairedAt = ack.pairedAt,
                lastSyncAt = ack.pairedAt
            )
            storage.savePairedMac(record)
            _state.value = _state.value.copy(
                pairedMac = record,
                isSyncing = false,
                statusMessage = "Paired with ${record.deviceName}"
            )
            syncNow().getOrThrow()
        }.onFailure { err ->
            _state.value = _state.value.copy(isSyncing = false, errorMessage = err.message ?: "Pairing error")
        }
    }

    suspend fun syncNow(): Result<Unit> = withContext(Dispatchers.IO) {
        val mac = _state.value.pairedMac ?: return@withContext Result.failure(IllegalStateException("Not paired with Mac"))
        _state.value = _state.value.copy(isSyncing = true, errorMessage = null)
        runCatching {
            val sharedSecret = KloakCrypto.computeSharedSecret(identity.privateKeyBase64, mac.publicKeyBase64)
            val sessionKey = KloakCrypto.deriveSessionKey(sharedSecret, mac.deviceId, identity.deviceId)
            val vaultState = repo.state.value

            val inner = LanSyncInnerRequest(
                requestId = UUID.randomUUID().toString().lowercase(),
                timestampMs = System.currentTimeMillis(),
                action = "sync",
                clientUpdatedAt = vaultState.metadata.lastSyncAt,
                clientItems = if (vaultState.isUnlocked) vaultState.items else null,
                clientFolders = if (vaultState.isUnlocked) vaultState.folders else null,
                clientTombstones = storage.loadTombstones(),
                clientUnlocked = vaultState.isUnlocked
            )
            val sealed = KloakCrypto.sealLanEnvelope(sessionKey, identity.deviceId, inner)
            val candidateHosts = (mac.hosts + _state.value.discoveredMacs.mapNotNull { it.host }).distinct()
            val (respRaw, usedHost) = postToReachableHost(
                candidateHosts,
                mac.port,
                "/lan/v1/sync",
                KloakCrypto.json.encodeToString(sealed)
            )
            val respEnv = KloakCrypto.json.decodeFromString<LanEncryptedEnvelope>(respRaw)
            val innerResp = KloakCrypto.openLanEnvelope<LanSyncInnerResponse>(sessionKey, respEnv)
            repo.applySyncResponse(innerResp)

            val updatedMac = mac.copy(
                hosts = (listOf(usedHost) + mac.hosts.filter { it != usedHost }).distinct(),
                lastSyncAt = VaultMerge.nowIso()
            )
            storage.savePairedMac(updatedMac)
            _state.value = _state.value.copy(
                pairedMac = updatedMac,
                isSyncing = false,
                statusMessage = repo.state.value.metadata.lastSyncSummary ?: "Synced",
                errorMessage = null
            )
        }.onFailure { err ->
            _state.value = _state.value.copy(isSyncing = false, errorMessage = err.message ?: "LAN sync failed")
        }
    }

    private fun postToReachableHost(hosts: List<String>, port: Int, path: String, jsonBody: String): Pair<String, String> {
        var lastError: Throwable = IllegalStateException("No reachable Mac host on local Wi-Fi")
        for (host in hosts) {
            if (host.isBlank()) continue
            try {
                val url = URL("http://$host:$port$path")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 5000
                    readTimeout = 8000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                }
                conn.outputStream.use { it.write(jsonBody.toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val body = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.readText().orEmpty()
                if (code in 200..299) {
                    return body to host
                }
                lastError = IllegalStateException("Mac rejected request (HTTP $code): $body")
            } catch (t: Throwable) {
                lastError = t
            }
        }
        throw lastError
    }
}
