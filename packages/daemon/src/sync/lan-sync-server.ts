/**
 * Kloak Daemon — Authenticated E2EE LAN Sync HTTP Server
 *
 * Binds 0.0.0.0 on a local-network port (default 53154) and exposes ONLY
 * authenticated pairing (`POST /lan/v1/pair`) and X25519+AES-256-GCM
 * encrypted vault sync (`POST /lan/v1/sync`, `GET /lan/v1/health`).
 */

import * as http from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import {
  DEFAULT_VAULT_DIR,
  DeletedTombstone,
  LAN_PAIRING_TTL_MS,
  LAN_SYNC_DEFAULT_PORT,
  LanIdentity,
  LanPairAckPayload,
  LanPairRequest,
  LanEncryptedEnvelope,
  LanSyncInnerRequest,
  LanSyncInnerResponse,
  PairedDeviceRecord,
  PairingUriPayload,
  ReplayGuard,
  VaultManager,
  buildPairingUri,
  computeX25519SharedSecret,
  derivePairingKey,
  deriveSessionKey,
  generatePairingCode,
  generateX25519Identity,
  normalizeTombstones,
  openLanEnvelope,
  sealLanEnvelope,
  verifyPairingProofHmac
} from '@kloak/core';

interface ActivePairingSession {
  code: string;
  expiresAtMs: number;
  uri: string;
}

export interface LanSyncServerOptions {
  stateDir?: string;
  port?: number;
  host?: string;
  deviceName?: string;
  autoAdvertise?: boolean;
}

export function getLanIPv4Addresses(): string[] {
  const ifaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(ifaces)) {
    if (!entries) continue;
    for (const addr of entries) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254.')) {
        ips.push(addr.address);
      }
    }
  }
  return ips.length > 0 ? ips : ['127.0.0.1'];
}

export class LanSyncServer {
  private readonly vaultManager: VaultManager;
  private readonly stateDir: string;
  private readonly identityPath: string;
  private readonly devicesPath: string;
  private readonly tombstonesPath: string;
  private readonly host: string;
  private requestedPort: number;
  private boundPort: number;
  private identity: LanIdentity;
  private pairedDevices: PairedDeviceRecord[] = [];
  private tombstones: DeletedTombstone[] = [];
  private activePairing: ActivePairingSession | null = null;
  private readonly replayGuard = new ReplayGuard();
  private server: http.Server | null = null;

  constructor(vaultManager: VaultManager, options: LanSyncServerOptions = {}) {
    this.vaultManager = vaultManager;
    this.stateDir = options.stateDir || DEFAULT_VAULT_DIR;
    this.identityPath = path.join(this.stateDir, 'lan-identity.json');
    this.devicesPath = path.join(this.stateDir, 'paired-devices.json');
    this.tombstonesPath = path.join(this.stateDir, 'sync-tombstones.json');
    this.host = options.host || '0.0.0.0';
    this.requestedPort = options.port ?? LAN_SYNC_DEFAULT_PORT;
    this.boundPort = this.requestedPort;

    if (!fs.existsSync(this.stateDir)) {
      fs.mkdirSync(this.stateDir, { recursive: true, mode: 0o700 });
    }
    this.identity = this.loadOrCreateIdentity(options.deviceName);
    this.pairedDevices = this.loadJsonFile<PairedDeviceRecord[]>(this.devicesPath, []);
    this.tombstones = this.loadJsonFile<DeletedTombstone[]>(this.tombstonesPath, []);
  }

  public getBoundPort(): number {
    return this.boundPort;
  }

  public getIdentity(): LanIdentity {
    return this.identity;
  }

  public listPairedDevices(): PairedDeviceRecord[] {
    return this.pairedDevices.filter((d) => !d.revoked);
  }

  public revokeDevice(deviceId: string): boolean {
    const idx = this.pairedDevices.findIndex((d) => d.deviceId === deviceId);
    if (idx === -1) return false;
    this.pairedDevices[idx] = { ...this.pairedDevices[idx], revoked: true };
    this.saveJsonFile(this.devicesPath, this.pairedDevices);
    return true;
  }

  public recordTombstones(entries: DeletedTombstone[]): void {
    this.tombstones = normalizeTombstones([...this.tombstones, ...entries]);
    this.saveJsonFile(this.tombstonesPath, this.tombstones);
  }

  public startPairingSession(ttlMs: number = LAN_PAIRING_TTL_MS): PairingUriPayload & { uri: string; expiresAt: string } {
    const code = generatePairingCode();
    const hosts = (this.host === '127.0.0.1' || this.host === 'localhost')
      ? [this.host]
      : getLanIPv4Addresses();
    const port = this.boundPort > 0 ? this.boundPort : this.requestedPort;
    const payload: PairingUriPayload = {
      hosts,
      port,
      deviceId: this.identity.deviceId,
      publicKeyBase64: this.identity.publicKeyBase64,
      code,
      deviceName: this.identity.deviceName
    };
    const uri = buildPairingUri(payload);
    const expiresAtMs = Date.now() + ttlMs;
    this.activePairing = { code, expiresAtMs, uri };
    return {
      ...payload,
      uri,
      expiresAt: new Date(expiresAtMs).toISOString()
    };
  }

  public getStatus(): {
    running: boolean;
    port: number;
    hosts: string[];
    deviceId: string;
    deviceName: string;
    pairedCount: number;
    pairingActive: boolean;
    pairingExpiresAt?: string;
  } {
    const pairingValid = !!this.activePairing && Date.now() < this.activePairing.expiresAtMs;
    return {
      running: this.server !== null,
      port: this.boundPort,
      hosts: getLanIPv4Addresses(),
      deviceId: this.identity.deviceId,
      deviceName: this.identity.deviceName,
      pairedCount: this.listPairedDevices().length,
      pairingActive: pairingValid,
      pairingExpiresAt: pairingValid && this.activePairing
        ? new Date(this.activePairing.expiresAtMs).toISOString()
        : undefined
    };
  }

  public start(): Promise<number> {
    if (this.server) return Promise.resolve(this.boundPort);
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        this.handleHttpRequest(req, res).catch((err) => {
          this.sendJson(res, 500, { error: err?.message || 'Internal LAN Sync error' });
        });
      });

      server.on('error', (err) => {
        if (!this.server) {
          reject(err);
        }
      });

      server.listen(this.requestedPort, this.host, () => {
        this.server = server;
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          this.boundPort = addr.port;
        }
        resolve(this.boundPort);
      });
    });
  }

  public stop(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.server) {
        resolve();
        return;
      }
      const srv = this.server;
      this.server = null;
      srv.close(() => resolve());
    });
  }

  public async handleHttpRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const method = (req.method || 'GET').toUpperCase();
    const urlPath = (req.url || '/').split('?')[0];

    if (method === 'GET' && urlPath === '/lan/v1/health') {
      this.sendJson(res, 200, {
        service: 'kloak-lan-sync',
        version: 1,
        deviceId: this.identity.deviceId,
        deviceName: this.identity.deviceName,
        isUnlocked: this.vaultManager.isUnlocked(),
        isInitialized: this.vaultManager.isInitialized()
      });
      return;
    }

    if (method !== 'POST') {
      this.sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    const bodyRaw = await this.readRequestBody(req);
    if (urlPath === '/lan/v1/pair') {
      const pairReq = JSON.parse(bodyRaw) as LanPairRequest;
      const result = this.processPairRequest(pairReq);
      this.sendJson(res, 200, result);
      return;
    }

    if (urlPath === '/lan/v1/sync') {
      const envelope = JSON.parse(bodyRaw) as LanEncryptedEnvelope;
      const respEnvelope = this.processSyncEnvelope(envelope);
      this.sendJson(res, 200, respEnvelope);
      return;
    }

    this.sendJson(res, 404, { error: 'Not found' });
  }

  public processPairRequest(req: LanPairRequest): { status: 'paired'; envelope: LanEncryptedEnvelope } {
    if (!this.activePairing || Date.now() > this.activePairing.expiresAtMs) {
      throw new Error('No active pairing session or pairing PIN expired.');
    }

    this.replayGuard.checkAndRecord(`pair:${req.deviceId}`, req.nonceBase64, req.timestampMs);

    const sharedSecret = computeX25519SharedSecret(
      this.identity.privateKeyBase64,
      req.publicKeyBase64
    );
    const pairingKey = derivePairingKey(
      sharedSecret,
      this.activePairing.code,
      this.identity.deviceId,
      req.deviceId
    );

    const valid = verifyPairingProofHmac(
      pairingKey,
      this.identity.deviceId,
      req.deviceId,
      req.nonceBase64,
      req.timestampMs,
      req.proofHmacBase64
    );

    if (!valid) {
      throw new Error('Invalid pairing code or proof signature.');
    }

    const nowIso = new Date().toISOString();
    const record: PairedDeviceRecord = {
      deviceId: req.deviceId,
      deviceName: req.deviceName || 'Mobile Device',
      platform: req.platform || 'ios',
      publicKeyBase64: req.publicKeyBase64,
      pairedAt: nowIso,
      lastSyncAt: nowIso,
      revoked: false
    };

    const existingIdx = this.pairedDevices.findIndex((d) => d.deviceId === req.deviceId);
    if (existingIdx >= 0) {
      this.pairedDevices[existingIdx] = record;
    } else {
      this.pairedDevices.push(record);
    }
    this.saveJsonFile(this.devicesPath, this.pairedDevices);

    // One-time pairing PIN consumption
    this.activePairing = null;

    const ack: LanPairAckPayload = {
      macDeviceId: this.identity.deviceId,
      macName: this.identity.deviceName,
      macPublicKeyBase64: this.identity.publicKeyBase64,
      pairedAt: nowIso
    };
    const envelope = sealLanEnvelope(pairingKey, this.identity.deviceId, ack);
    return { status: 'paired', envelope };
  }

  public processSyncEnvelope(envelope: LanEncryptedEnvelope): LanEncryptedEnvelope {
    const peer = this.pairedDevices.find((d) => d.deviceId === envelope.senderDeviceId && !d.revoked);
    if (!peer) {
      throw new Error('Untrusted or revoked mobile device.');
    }

    const sharedSecret = computeX25519SharedSecret(
      this.identity.privateKeyBase64,
      peer.publicKeyBase64
    );
    const sessionKey = deriveSessionKey(sharedSecret, this.identity.deviceId, peer.deviceId);

    const inner = openLanEnvelope<LanSyncInnerRequest>(sessionKey, envelope);
    this.replayGuard.checkAndRecord(inner.requestId, envelope.nonceBase64, inner.timestampMs);

    // Update peer last sync timestamp
    const nowIso = new Date().toISOString();
    const peerIdx = this.pairedDevices.findIndex((d) => d.deviceId === peer.deviceId);
    if (peerIdx >= 0) {
      this.pairedDevices[peerIdx] = { ...this.pairedDevices[peerIdx], lastSyncAt: nowIso };
      this.saveJsonFile(this.devicesPath, this.pairedDevices);
    }

    let responsePayload: LanSyncInnerResponse;
    const isUnlocked = this.vaultManager.isUnlocked();

    if (inner.action === 'ping') {
      responsePayload = {
        requestId: inner.requestId,
        timestampMs: Date.now(),
        macUnlocked: isUnlocked,
        macDeviceId: this.identity.deviceId,
        macName: this.identity.deviceName,
        vaultUpdatedAt: this.vaultManager.getPayloadUpdatedAt()
      };
    } else if (isUnlocked) {
      if (inner.clientTombstones && inner.clientTombstones.length > 0) {
        this.recordTombstones(inner.clientTombstones);
      }

      const mergeResult = this.vaultManager.applyLanMerge(
        inner.clientItems || [],
        inner.clientFolders || [],
        this.tombstones
      );
      this.tombstones = mergeResult.tombstones;
      this.saveJsonFile(this.tombstonesPath, this.tombstones);

      responsePayload = {
        requestId: inner.requestId,
        timestampMs: Date.now(),
        macUnlocked: true,
        macDeviceId: this.identity.deviceId,
        macName: this.identity.deviceName,
        vaultFile: this.vaultManager.getVaultFile() ?? undefined,
        items: mergeResult.items,
        folders: mergeResult.folders,
        tombstones: this.tombstones,
        vaultUpdatedAt: this.vaultManager.getPayloadUpdatedAt(),
        stats: mergeResult.stats
      };
    } else {
      // Mac vault is locked: still send encrypted VaultFile so mobile can unlock locally,
      // and signal `pendingMacUnlock` if client sent unlocked local mutations.
      const hasClientMutations =
        (inner.clientItems && inner.clientItems.length > 0) ||
        (inner.clientTombstones && inner.clientTombstones.length > 0);
      responsePayload = {
        requestId: inner.requestId,
        timestampMs: Date.now(),
        macUnlocked: false,
        macDeviceId: this.identity.deviceId,
        macName: this.identity.deviceName,
        vaultFile: this.vaultManager.getVaultFile() ?? undefined,
        tombstones: this.tombstones,
        pendingMacUnlock: Boolean(hasClientMutations)
      };
    }

    return sealLanEnvelope(sessionKey, this.identity.deviceId, responsePayload);
  }

  private loadOrCreateIdentity(deviceName?: string): LanIdentity {
    const existing = this.loadJsonFile<LanIdentity | null>(this.identityPath, null);
    if (existing && existing.deviceId && existing.publicKeyBase64 && existing.privateKeyBase64) {
      return existing;
    }
    const created = generateX25519Identity(
      deviceName || os.hostname().replace(/\.local$/i, '') || 'Kloak Desktop',
      'desktop'
    );
    this.saveJsonFile(this.identityPath, created);
    return created;
  }

  private loadJsonFile<T>(filePath: string, fallback: T): T {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private saveJsonFile(filePath: string, data: unknown): void {
    const tmp = `${filePath}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf-8', mode: 0o600 });
    fs.renameSync(tmp, filePath);
  }

  private readRequestBody(req: http.IncomingMessage): Promise<string> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let total = 0;
      const maxBytes = 16 * 1024 * 1024;
      req.on('data', (chunk: Buffer) => {
        total += chunk.length;
        if (total > maxBytes) {
          reject(new Error('LAN request body too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      req.on('error', reject);
    });
  }

  private sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
    const json = JSON.stringify(payload);
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(json, 'utf-8')
    });
    res.end(json);
  }
}
