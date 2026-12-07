import { describe, it, before, after } from 'node:test';
import * as assert from 'node:assert';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import * as http from 'node:http';
import {
  VaultManager,
  VaultItem,
  VaultFolder,
  DeletedTombstone,
  mergeVaultStates,
  generateX25519Identity,
  computeX25519SharedSecret,
  derivePairingKey,
  deriveSessionKey,
  computePairingProofHmac,
  buildPairingUri,
  parsePairingUri,
  sealLanEnvelope,
  openLanEnvelope,
  LanPairAckPayload,
  LanEncryptedEnvelope,
  LanSyncInnerRequest,
  LanSyncInnerResponse
} from '@kloak/core';
import { LanSyncServer } from '../../daemon/dist/sync/lan-sync-server.js';

function httpPostJson(url: string, body: unknown): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const raw = JSON.stringify(body);
    const parsed = new URL(url);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(raw, 'utf-8')
        }
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          resolve({ status: res.statusCode || 0, data: JSON.parse(text) });
        });
      }
    );
    req.on('error', reject);
    req.write(raw);
    req.end();
  });
}

describe('Kloak E2EE LAN Sync & Bidirectional Merge', () => {
  const tempDir = path.join(os.tmpdir(), `kloak-lan-test-${Date.now()}`);
  const vaultPath = path.join(tempDir, 'vault.kloak');
  const stateDir = path.join(tempDir, 'state');
  let vaultManager: VaultManager;
  let lanServer: LanSyncServer;
  let port: number;

  before(async () => {
    fs.mkdirSync(stateDir, { recursive: true });
    vaultManager = new VaultManager(vaultPath);
    vaultManager.createVault('LanSyncMaster123!');
    vaultManager.addItem({
      type: 'login',
      title: 'GitHub',
      username: 'naetik',
      password: 'OldDesktopPassword!',
      urls: ['https://github.com/login'],
      tags: ['dev'],
      favorite: true,
      trashed: false
    });

    lanServer = new LanSyncServer(vaultManager, {
      stateDir,
      port: 0,
      host: '127.0.0.1',
      deviceName: 'MacBook Test'
    });
    port = await lanServer.start();
  });

  after(async () => {
    await lanServer.stop();
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  it('parses and builds valid kloak-pair URIs', () => {
    const uri = buildPairingUri({
      hosts: ['192.168.1.42', '10.0.0.5'],
      port: 53154,
      deviceId: 'mac-1',
      publicKeyBase64: Buffer.alloc(32, 7).toString('base64'),
      code: '482910',
      deviceName: 'Mac Studio'
    });
    const parsed = parsePairingUri(uri);
    assert.deepStrictEqual(parsed.hosts, ['192.168.1.42', '10.0.0.5']);
    assert.strictEqual(parsed.port, 53154);
    assert.strictEqual(parsed.code, '482910');
    assert.strictEqual(parsed.deviceName, 'Mac Studio');
  });

  it('merges bidirectional edits, additions, soft-trash, and tombstones deterministically', () => {
    const sharedItemOlder: VaultItem = {
      id: 'item-shared',
      type: 'login',
      title: 'Linear',
      username: 'me@kloak.app',
      password: 'old',
      urls: ['https://linear.app'],
      tags: [],
      favorite: false,
      trashed: false,
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z'
    };
    const sharedItemNewer: VaultItem = {
      ...sharedItemOlder,
      password: 'updated-on-phone',
      updatedAt: '2026-01-02T12:00:00.000Z'
    };
    const mobileNewItem: VaultItem = {
      id: 'item-mobile-new',
      type: 'login',
      title: 'Mobile Added Bank',
      username: 'user@bank.com',
      password: 'PhoneCreatedPass99!',
      totpSecret: 'JBSWY3DPEHPK3PXP',
      urls: ['https://bank.com'],
      tags: ['mobile'],
      favorite: false,
      trashed: false,
      createdAt: '2026-01-03T09:00:00.000Z',
      updatedAt: '2026-01-03T09:00:00.000Z'
    };
    const purgedItem: VaultItem = {
      id: 'item-purged',
      type: 'login',
      title: 'Old Service',
      urls: [],
      tags: [],
      favorite: false,
      trashed: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T01:00:00.000Z'
    };
    const tombstones: DeletedTombstone[] = [
      { id: 'item-purged', kind: 'item', deletedAt: '2026-01-02T00:00:00.000Z' }
    ];

    const localFolders: VaultFolder[] = [{ id: 'f_work', name: 'Work' }];
    const remoteFolders: VaultFolder[] = [{ id: 'f_mobile', name: 'Phone' }];

    const result = mergeVaultStates({
      localItems: [sharedItemOlder, purgedItem],
      localFolders,
      remoteItems: [sharedItemNewer, mobileNewItem, purgedItem],
      remoteFolders,
      tombstones,
      now: new Date('2026-01-05T00:00:00.000Z')
    });

    assert.strictEqual(result.items.length, 2);
    assert.strictEqual(result.items.find((i) => i.id === 'item-shared')?.password, 'updated-on-phone');
    assert.ok(result.items.some((i) => i.id === 'item-mobile-new' && i.totpSecret === 'JBSWY3DPEHPK3PXP'));
    assert.strictEqual(result.items.some((i) => i.id === 'item-purged'), false);
    assert.strictEqual(result.folders.length, 2);
    assert.strictEqual(result.stats.removedByTombstone, 1);
  });

  it('executes full X25519 + HKDF pairing, E2EE bidirectional sync, replay blocking, and revocation over HTTP', async () => {
    const mobile = generateX25519Identity('iPhone 17 Pro', 'ios', 'ios-device-1');
    const pairing = lanServer.startPairingSession(60_000);
    const parsedUri = parsePairingUri(pairing.uri);

    // 1. Reject wrong PIN
    const wrongSS = computeX25519SharedSecret(mobile.privateKeyBase64, parsedUri.publicKeyBase64);
    const wrongPairingKey = derivePairingKey(wrongSS, '000000', parsedUri.deviceId, mobile.deviceId);
    const badNonce = crypto.randomBytes(12).toString('base64');
    const badTs = Date.now();
    const badPairResp = await httpPostJson(`http://127.0.0.1:${port}/lan/v1/pair`, {
      deviceId: mobile.deviceId,
      deviceName: mobile.deviceName,
      platform: 'ios',
      publicKeyBase64: mobile.publicKeyBase64,
      proofHmacBase64: computePairingProofHmac(wrongPairingKey, parsedUri.deviceId, mobile.deviceId, badNonce, badTs),
      nonceBase64: badNonce,
      timestampMs: badTs
    });
    assert.strictEqual(badPairResp.status, 500);

    // 2. Pair with valid PIN & verify encrypted ack
    const sharedSecret = computeX25519SharedSecret(mobile.privateKeyBase64, parsedUri.publicKeyBase64);
    const pairingKey = derivePairingKey(sharedSecret, parsedUri.code, parsedUri.deviceId, mobile.deviceId);
    const pairNonce = crypto.randomBytes(12).toString('base64');
    const pairTs = Date.now();
    const pairResp = await httpPostJson(`http://127.0.0.1:${port}/lan/v1/pair`, {
      deviceId: mobile.deviceId,
      deviceName: mobile.deviceName,
      platform: 'ios',
      publicKeyBase64: mobile.publicKeyBase64,
      proofHmacBase64: computePairingProofHmac(pairingKey, parsedUri.deviceId, mobile.deviceId, pairNonce, pairTs),
      nonceBase64: pairNonce,
      timestampMs: pairTs
    });
    assert.strictEqual(pairResp.status, 200);
    assert.strictEqual(pairResp.data.status, 'paired');
    const ack = openLanEnvelope<LanPairAckPayload>(pairingKey, pairResp.data.envelope);
    assert.strictEqual(ack.macDeviceId, parsedUri.deviceId);

    // 3. Perform bidirectional E2EE sync: push mobile item to Mac and pull desktop GitHub item
    const sessionKey = deriveSessionKey(sharedSecret, parsedUri.deviceId, mobile.deviceId);
    const mobileItem: VaultItem = {
      id: 'mobile-item-42',
      type: 'login',
      title: 'Linear Mobile',
      username: 'mobile@kloak.dev',
      password: 'MobileCreatedPassword#42',
      urls: ['https://linear.app'],
      tags: ['ios'],
      favorite: false,
      trashed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date(Date.now() + 5000).toISOString()
    };

    const syncInner: LanSyncInnerRequest = {
      requestId: crypto.randomUUID(),
      timestampMs: Date.now(),
      action: 'sync',
      clientItems: [mobileItem],
      clientFolders: [],
      clientTombstones: [],
      clientUnlocked: true
    };
    const requestEnvelope = sealLanEnvelope(sessionKey, mobile.deviceId, syncInner);
    const syncResp = await httpPostJson(`http://127.0.0.1:${port}/lan/v1/sync`, requestEnvelope);
    assert.strictEqual(syncResp.status, 200);

    const decryptedResp = openLanEnvelope<LanSyncInnerResponse>(
      sessionKey,
      syncResp.data as LanEncryptedEnvelope
    );
    assert.strictEqual(decryptedResp.macUnlocked, true);
    assert.ok(decryptedResp.vaultFile?.header);
    assert.ok(decryptedResp.items?.some((i) => i.id === 'mobile-item-42'));
    assert.ok(decryptedResp.items?.some((i) => i.title === 'GitHub'));
    assert.ok(vaultManager.getItems().some((i) => i.id === 'mobile-item-42'));

    // 4. Reject replayed identical envelope
    const replayResp = await httpPostJson(`http://127.0.0.1:${port}/lan/v1/sync`, requestEnvelope);
    assert.strictEqual(replayResp.status, 500);

    // 5. While locked, Mac still delivers encrypted VaultFile for offline biometric/master unlock
    vaultManager.lock();
    const lockedReq = sealLanEnvelope(sessionKey, mobile.deviceId, {
      requestId: crypto.randomUUID(),
      timestampMs: Date.now(),
      action: 'sync',
      clientUnlocked: false
    } satisfies LanSyncInnerRequest);
    const lockedSyncResp = await httpPostJson(`http://127.0.0.1:${port}/lan/v1/sync`, lockedReq);
    assert.strictEqual(lockedSyncResp.status, 200);
    const lockedDecrypted = openLanEnvelope<LanSyncInnerResponse>(sessionKey, lockedSyncResp.data);
    assert.strictEqual(lockedDecrypted.macUnlocked, false);
    assert.ok(lockedDecrypted.vaultFile?.encryptedPayload.ciphertext);

    // 6. Revoking device immediately rejects subsequent requests
    assert.strictEqual(lanServer.revokeDevice(mobile.deviceId), true);
    const revokedReq = sealLanEnvelope(sessionKey, mobile.deviceId, {
      requestId: crypto.randomUUID(),
      timestampMs: Date.now(),
      action: 'ping'
    } satisfies LanSyncInnerRequest);
    const revokedResp = await httpPostJson(`http://127.0.0.1:${port}/lan/v1/sync`, revokedReq);
    assert.strictEqual(revokedResp.status, 500);
  });
});
