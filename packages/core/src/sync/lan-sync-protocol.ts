/**
 * Kloak Core — End-to-End Encrypted LAN Sync Protocol (`kloak-lan-v1`)
 *
 * Uses raw 32-byte X25519 Diffie-Hellman keypairs (RFC 7748), HKDF-SHA256,
 * HMAC-SHA256 pairing proof-of-possession, and AES-256-GCM authenticated
 * envelopes with replay protection. Byte-for-byte compatible with macOS/iOS
 * CryptoKit (`Curve25519.KeyAgreement`) and Android pure Kotlin X25519.
 */

import * as crypto from 'node:crypto';
import { VaultFile, VaultFolder, VaultItem } from '../models/vault.js';
import { DeletedTombstone } from './vault-merge.js';

export const LAN_SYNC_PROTOCOL_VERSION = 1;
export const LAN_SYNC_DEFAULT_PORT = 53154;
export const LAN_SYNC_SERVICE_TYPE = '_kloak-sync._tcp';
export const LAN_PAIRING_TTL_MS = 180_000;
export const LAN_MAX_CLOCK_SKEW_MS = 120_000;
export const LAN_REPLAY_WINDOW_MS = 300_000;

// RFC 8410 DER prefixes for wrapping/unwrapping raw 32-byte X25519 keys.
const X25519_SPKI_PREFIX = Buffer.from('302a300506032b656e032100', 'hex');
const X25519_PKCS8_PREFIX = Buffer.from('302e020100300506032b656e04220420', 'hex');

export type MobilePlatform = 'ios' | 'android' | 'desktop';

export interface LanIdentity {
  deviceId: string;
  deviceName: string;
  platform: MobilePlatform;
  publicKeyBase64: string; // 32 raw bytes
  privateKeyBase64: string; // 32 raw bytes
}

export interface PairedDeviceRecord {
  deviceId: string;
  deviceName: string;
  platform: MobilePlatform;
  publicKeyBase64: string;
  pairedAt: string;
  lastSyncAt?: string;
  revoked: boolean;
}

export interface PairingUriPayload {
  hosts: string[];
  port: number;
  deviceId: string;
  publicKeyBase64: string;
  code: string;
  deviceName: string;
}

export interface LanPairRequest {
  deviceId: string;
  deviceName: string;
  platform: MobilePlatform;
  publicKeyBase64: string;
  proofHmacBase64: string;
  nonceBase64: string;
  timestampMs: number;
}

export interface LanPairAckPayload {
  macDeviceId: string;
  macName: string;
  macPublicKeyBase64: string;
  pairedAt: string;
}

export interface LanEncryptedEnvelope {
  version: number;
  senderDeviceId: string;
  nonceBase64: string; // 12 bytes
  ciphertextBase64: string;
  tagBase64: string; // 16 bytes
}

export interface LanPairResponse {
  status: 'paired';
  envelope: LanEncryptedEnvelope;
}

export interface LanSyncInnerRequest {
  requestId: string;
  timestampMs: number;
  action: 'ping' | 'sync';
  clientUpdatedAt?: string;
  clientItems?: VaultItem[];
  clientFolders?: VaultFolder[];
  clientTombstones?: DeletedTombstone[];
  clientUnlocked?: boolean;
}

export interface LanSyncInnerResponse {
  requestId: string;
  timestampMs: number;
  macUnlocked: boolean;
  macDeviceId: string;
  macName: string;
  vaultFile?: VaultFile;
  items?: VaultItem[];
  folders?: VaultFolder[];
  tombstones?: DeletedTombstone[];
  vaultUpdatedAt?: string;
  stats?: {
    addedFromRemote: number;
    updatedFromRemote: number;
    keptLocal: number;
    removedByTombstone: number;
  };
  pendingMacUnlock?: boolean;
}

export function generateX25519Identity(
  deviceName: string,
  platform: MobilePlatform = 'desktop',
  deviceId: string = crypto.randomUUID()
): LanIdentity {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('x25519');
  const spki = publicKey.export({ format: 'der', type: 'spki' });
  const pkcs8 = privateKey.export({ format: 'der', type: 'pkcs8' });
  const rawPub = spki.subarray(spki.length - 32);
  const rawPriv = pkcs8.subarray(pkcs8.length - 32);

  return {
    deviceId,
    deviceName,
    platform,
    publicKeyBase64: rawPub.toString('base64'),
    privateKeyBase64: rawPriv.toString('base64')
  };
}

export function computeX25519SharedSecret(
  myPrivateKeyBase64: string,
  peerPublicKeyBase64: string
): Buffer {
  const rawPriv = Buffer.from(myPrivateKeyBase64, 'base64');
  const rawPub = Buffer.from(peerPublicKeyBase64, 'base64');
  if (rawPriv.length !== 32 || rawPub.length !== 32) {
    throw new Error('X25519 keys must be exactly 32 raw bytes.');
  }

  const privKey = crypto.createPrivateKey({
    key: Buffer.concat([X25519_PKCS8_PREFIX, rawPriv]),
    format: 'der',
    type: 'pkcs8'
  });
  const pubKey = crypto.createPublicKey({
    key: Buffer.concat([X25519_SPKI_PREFIX, rawPub]),
    format: 'der',
    type: 'spki'
  });

  const shared = crypto.diffieHellman({ privateKey: privKey, publicKey: pubKey });
  // RFC 7748: reject low-order all-zero shared secrets
  if (shared.every((b) => b === 0)) {
    throw new Error('Rejected invalid X25519 low-order public key.');
  }
  return shared;
}

export function derivePairingKey(
  sharedSecret: Buffer,
  pairingCode: string,
  macDeviceId: string,
  clientDeviceId: string
): Buffer {
  const salt = Buffer.from('kloak-pair-v1', 'utf8');
  const info = Buffer.from(`pair:${pairingCode}:${macDeviceId}:${clientDeviceId}`, 'utf8');
  return Buffer.from(crypto.hkdfSync('sha256', sharedSecret, salt, info, 32));
}

export function deriveSessionKey(
  sharedSecret: Buffer,
  macDeviceId: string,
  clientDeviceId: string
): Buffer {
  const salt = Buffer.from('kloak-lan-sync-v1', 'utf8');
  const info = Buffer.from(`session:${macDeviceId}:${clientDeviceId}`, 'utf8');
  return Buffer.from(crypto.hkdfSync('sha256', sharedSecret, salt, info, 32));
}

export function computePairingProofHmac(
  pairingKey: Buffer,
  macDeviceId: string,
  clientDeviceId: string,
  nonceBase64: string,
  timestampMs: number
): string {
  const message = `${macDeviceId}:${clientDeviceId}:${nonceBase64}:${timestampMs}`;
  return crypto.createHmac('sha256', pairingKey).update(message, 'utf8').digest('base64');
}

export function verifyPairingProofHmac(
  pairingKey: Buffer,
  macDeviceId: string,
  clientDeviceId: string,
  nonceBase64: string,
  timestampMs: number,
  providedHmacBase64: string
): boolean {
  const expected = Buffer.from(
    computePairingProofHmac(pairingKey, macDeviceId, clientDeviceId, nonceBase64, timestampMs),
    'base64'
  );
  const actual = Buffer.from(providedHmacBase64, 'base64');
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function sealLanEnvelope<T>(
  key: Buffer,
  senderDeviceId: string,
  payload: T
): LanEncryptedEnvelope {
  const nonce = crypto.randomBytes(12);
  const aad = Buffer.from(`kloak-lan-v1:${senderDeviceId}`, 'utf8');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(aad);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    version: LAN_SYNC_PROTOCOL_VERSION,
    senderDeviceId,
    nonceBase64: nonce.toString('base64'),
    ciphertextBase64: encrypted.toString('base64'),
    tagBase64: tag.toString('base64')
  };
}

export function openLanEnvelope<T>(
  key: Buffer,
  envelope: LanEncryptedEnvelope
): T {
  if (envelope.version !== LAN_SYNC_PROTOCOL_VERSION) {
    throw new Error(`Unsupported LAN envelope version: ${envelope.version}`);
  }
  const nonce = Buffer.from(envelope.nonceBase64, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertextBase64, 'base64');
  const tag = Buffer.from(envelope.tagBase64, 'base64');
  const aad = Buffer.from(`kloak-lan-v1:${envelope.senderDeviceId}`, 'utf8');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8')) as T;
}

export function generatePairingCode(): string {
  const num = crypto.randomInt(0, 1_000_000);
  return num.toString().padStart(6, '0');
}

export function buildPairingUri(payload: PairingUriPayload): string {
  const params = new URLSearchParams({
    hosts: payload.hosts.join(','),
    port: String(payload.port),
    deviceId: payload.deviceId,
    pk: payload.publicKeyBase64,
    code: payload.code,
    name: payload.deviceName
  });
  return `kloak-pair://v1?${params.toString()}`;
}

export function parsePairingUri(uri: string): PairingUriPayload {
  const parsed = new URL(uri);
  if (parsed.protocol !== 'kloak-pair:') {
    throw new Error('Invalid pairing URI scheme.');
  }
  const hostsRaw = parsed.searchParams.get('hosts') || '';
  const hosts = hostsRaw.split(',').map((h) => h.trim()).filter(Boolean);
  const port = parseInt(parsed.searchParams.get('port') || '', 10);
  const deviceId = parsed.searchParams.get('deviceId') || '';
  const publicKeyBase64 = parsed.searchParams.get('pk') || '';
  const code = parsed.searchParams.get('code') || '';
  const deviceName = parsed.searchParams.get('name') || 'Kloak Mac';

  if (hosts.length === 0 || !Number.isFinite(port) || !deviceId || !publicKeyBase64 || !code) {
    throw new Error('Pairing URI missing required fields.');
  }

  return { hosts, port, deviceId, publicKeyBase64, code, deviceName };
}

export class ReplayGuard {
  private readonly seenIds = new Map<string, number>();

  public checkAndRecord(
    requestId: string,
    nonceBase64: string,
    timestampMs: number,
    nowMs: number = Date.now()
  ): void {
    if (Math.abs(nowMs - timestampMs) > LAN_MAX_CLOCK_SKEW_MS) {
      throw new Error('Request timestamp outside acceptable clock skew window.');
    }

    const cutoff = nowMs - LAN_REPLAY_WINDOW_MS;
    for (const [k, seenAt] of this.seenIds.entries()) {
      if (seenAt < cutoff) {
        this.seenIds.delete(k);
      }
    }

    const compositeKey = `${requestId}:${nonceBase64}`;
    if (this.seenIds.has(compositeKey)) {
      throw new Error('Replay detected: duplicate request/nonce.');
    }
    this.seenIds.set(compositeKey, nowMs);
  }
}
