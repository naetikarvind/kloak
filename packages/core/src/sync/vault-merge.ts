/**
 * Kloak Core — Conflict-Safe Bidirectional Vault Merge Engine
 *
 * Deterministically merges VaultItem & VaultFolder state across desktop & mobile devices
 * using per-item ISO-8601 `updatedAt` timestamps, soft-trash propagation, and permanent
 * delete tombstones.
 */

import { VaultFolder, VaultItem } from '../models/vault.js';

export type TombstoneKind = 'item' | 'folder';

export interface DeletedTombstone {
  id: string;
  kind: TombstoneKind;
  deletedAt: string; // ISO 8601
}

export interface VaultMergeInput {
  localItems: VaultItem[];
  localFolders: VaultFolder[];
  remoteItems: VaultItem[];
  remoteFolders: VaultFolder[];
  tombstones?: DeletedTombstone[];
  now?: Date;
  tombstoneRetentionDays?: number;
}

export interface VaultMergeStats {
  addedFromRemote: number;
  updatedFromRemote: number;
  keptLocal: number;
  removedByTombstone: number;
}

export interface VaultMergeResult {
  items: VaultItem[];
  folders: VaultFolder[];
  tombstones: DeletedTombstone[];
  stats: VaultMergeStats;
}

function parseTimestampMs(iso?: string): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeTombstones(
  tombstones: DeletedTombstone[],
  now: Date = new Date(),
  retentionDays: number = 30
): DeletedTombstone[] {
  const cutoffMs = now.getTime() - retentionDays * 24 * 60 * 60 * 1000;
  const latestByKey = new Map<string, DeletedTombstone>();

  for (const t of tombstones) {
    if (!t.id || !t.deletedAt) continue;
    const ts = parseTimestampMs(t.deletedAt);
    if (ts < cutoffMs) continue;
    const key = `${t.kind}:${t.id}`;
    const existing = latestByKey.get(key);
    if (!existing || parseTimestampMs(existing.deletedAt) < ts) {
      latestByKey.set(key, t);
    }
  }

  return Array.from(latestByKey.values()).sort((a, b) =>
    `${a.kind}:${a.id}`.localeCompare(`${b.kind}:${b.id}`)
  );
}

/**
 * Deterministically merges local and remote vault payloads without losing updates or
 * resurrecting permanently deleted entries.
 */
export function mergeVaultStates(input: VaultMergeInput): VaultMergeResult {
  const now = input.now ?? new Date();
  const retentionDays = input.tombstoneRetentionDays ?? 30;
  const normalizedTombstones = normalizeTombstones(
    input.tombstones ?? [],
    now,
    retentionDays
  );

  const itemTombstoneMap = new Map<string, number>();
  const folderTombstoneMap = new Map<string, number>();
  for (const t of normalizedTombstones) {
    const ts = parseTimestampMs(t.deletedAt);
    if (t.kind === 'item') {
      itemTombstoneMap.set(t.id, Math.max(itemTombstoneMap.get(t.id) ?? 0, ts));
    } else {
      folderTombstoneMap.set(t.id, Math.max(folderTombstoneMap.get(t.id) ?? 0, ts));
    }
  }

  const localMap = new Map<string, VaultItem>();
  for (const item of input.localItems) {
    localMap.set(item.id, item);
  }

  const remoteMap = new Map<string, VaultItem>();
  for (const item of input.remoteItems) {
    remoteMap.set(item.id, item);
  }

  const allIds = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);
  const mergedItems: VaultItem[] = [];
  const stats: VaultMergeStats = {
    addedFromRemote: 0,
    updatedFromRemote: 0,
    keptLocal: 0,
    removedByTombstone: 0
  };

  for (const id of allIds) {
    const localItem = localMap.get(id);
    const remoteItem = remoteMap.get(id);
    const deletedAtMs = itemTombstoneMap.get(id);

    let winner: VaultItem | undefined;
    let source: 'local' | 'remote-new' | 'remote-update' = 'local';

    if (localItem && !remoteItem) {
      winner = localItem;
      source = 'local';
    } else if (!localItem && remoteItem) {
      winner = remoteItem;
      source = 'remote-new';
    } else if (localItem && remoteItem) {
      const localTs = parseTimestampMs(localItem.updatedAt);
      const remoteTs = parseTimestampMs(remoteItem.updatedAt);
      if (remoteTs > localTs) {
        winner = remoteItem;
        source = 'remote-update';
      } else {
        winner = localItem;
        source = 'local';
      }
    }

    if (!winner) continue;

    // Permanent delete wins unless item was edited or recreated strictly after deletion.
    if (deletedAtMs !== undefined) {
      const winnerTs = parseTimestampMs(winner.updatedAt);
      if (deletedAtMs >= winnerTs) {
        stats.removedByTombstone += 1;
        continue;
      }
    }

    mergedItems.push(winner);
    if (source === 'local') {
      stats.keptLocal += 1;
    } else if (source === 'remote-new') {
      stats.addedFromRemote += 1;
    } else {
      stats.updatedFromRemote += 1;
    }
  }

  // Merge folders uniquely by id, honoring folder tombstones when present.
  const folderMap = new Map<string, VaultFolder>();
  for (const folder of input.localFolders) {
    if (!folderTombstoneMap.has(folder.id)) {
      folderMap.set(folder.id, folder);
    }
  }
  for (const folder of input.remoteFolders) {
    if (!folderTombstoneMap.has(folder.id) && !folderMap.has(folder.id)) {
      folderMap.set(folder.id, folder);
    }
  }

  return {
    items: mergedItems,
    folders: Array.from(folderMap.values()),
    tombstones: normalizedTombstones,
    stats
  };
}
