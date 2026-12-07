package com.kloak.mobile.sync

import com.kloak.mobile.models.*
import java.time.Instant

object VaultMerge {
    data class MergeResult(
        val items: List<VaultItem>,
        val folders: List<VaultFolder>,
        val tombstones: List<DeletedTombstone>,
        val stats: VaultMergeStats
    )

    fun parseEpochMs(iso: String?): Long {
        if (iso.isNullOrBlank()) return 0L
        return runCatching { Instant.parse(iso).toEpochMilli() }.getOrDefault(0L)
    }

    fun nowIso(): String = Instant.now().toString()

    fun normalizeTombstones(
        input: List<DeletedTombstone>,
        nowMs: Long = System.currentTimeMillis(),
        retentionDays: Long = 30
    ): List<DeletedTombstone> {
        val cutoff = nowMs - retentionDays * 86_400_000L
        val latest = LinkedHashMap<String, DeletedTombstone>()
        for (t in input) {
            if (t.id.isBlank()) continue
            val ts = parseEpochMs(t.deletedAt)
            if (ts < cutoff) continue
            val key = "${t.kind}:${t.id}"
            val existing = latest[key]
            if (existing == null || ts > parseEpochMs(existing.deletedAt)) {
                latest[key] = t
            }
        }
        return latest.values.sortedBy { "${it.kind}:${it.id}" }
    }

    fun merge(
        localItems: List<VaultItem>,
        localFolders: List<VaultFolder>,
        remoteItems: List<VaultItem>,
        remoteFolders: List<VaultFolder>,
        tombstones: List<DeletedTombstone>,
        nowMs: Long = System.currentTimeMillis()
    ): MergeResult {
        val cleanTombstones = normalizeTombstones(tombstones, nowMs)
        val itemTombstone = HashMap<String, Long>()
        val folderTombstone = HashMap<String, Long>()
        for (t in cleanTombstones) {
            val ts = parseEpochMs(t.deletedAt)
            if (t.kind == "folder") {
                folderTombstone[t.id] = maxOf(folderTombstone[t.id] ?: 0L, ts)
            } else {
                itemTombstone[t.id] = maxOf(itemTombstone[t.id] ?: 0L, ts)
            }
        }

        val localMap = localItems.associateBy { it.id }
        val remoteMap = remoteItems.associateBy { it.id }
        val allIds = (localMap.keys + remoteMap.keys).toSet()

        val mergedItems = ArrayList<VaultItem>()
        var addedFromRemote = 0
        var updatedFromRemote = 0
        var keptLocal = 0
        var removedByTombstone = 0

        for (id in allIds) {
            val l = localMap[id]
            val r = remoteMap[id]
            val winner: VaultItem
            val source: String
            if (l != null && r != null) {
                if (parseEpochMs(r.updatedAt) > parseEpochMs(l.updatedAt)) {
                    winner = r
                    source = "remote-update"
                } else {
                    winner = l
                    source = "local"
                }
            } else if (l != null) {
                winner = l
                source = "local"
            } else if (r != null) {
                winner = r
                source = "remote-new"
            } else continue

            val delTs = itemTombstone[id]
            if (delTs != null && delTs >= parseEpochMs(winner.updatedAt)) {
                removedByTombstone++
                continue
            }

            mergedItems.add(winner)
            when (source) {
                "local" -> keptLocal++
                "remote-new" -> addedFromRemote++
                else -> updatedFromRemote++
            }
        }

        mergedItems.sortByDescending { parseEpochMs(it.updatedAt) }

        val folderMap = LinkedHashMap<String, VaultFolder>()
        for (f in localFolders) {
            if (!folderTombstone.containsKey(f.id)) folderMap[f.id] = f
        }
        for (f in remoteFolders) {
            if (!folderTombstone.containsKey(f.id) && !folderMap.containsKey(f.id)) {
                folderMap[f.id] = f
            }
        }

        return MergeResult(
            items = mergedItems,
            folders = folderMap.values.sortedBy { it.name },
            tombstones = cleanTombstones,
            stats = VaultMergeStats(addedFromRemote, updatedFromRemote, keptLocal, removedByTombstone)
        )
    }
}
