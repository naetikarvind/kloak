/**
 * Kloak Daemon — shared-secret IPC auth token.
 *
 * Every local IPC transport (Unix socket, Windows named pipe, loopback TCP,
 * and the HTTP /rpc endpoint used by the browser extension) is reachable by
 * any other local process or, via Private Network Access, any PNA-permitted
 * website. A per-install random token, required on every RPC call except
 * daemon.ping, keeps dispatch restricted to callers that can read this
 * machine's own Kloak data directory or were handed the token explicitly
 * (the browser extension, over native messaging).
 */

import * as fs from 'node:fs';
import * as crypto from 'node:crypto';
import * as path from 'node:path';
import { DEFAULT_VAULT_DIR } from '../storage/vault-manager.js';

export const DAEMON_TOKEN_PATH = path.join(DEFAULT_VAULT_DIR, 'daemon.token');

/**
 * Reads the token from disk, generating and persisting a new one on first
 * run. Call this from the daemon process only; other processes should use
 * readDaemonToken() and surface an error if the daemon hasn't started yet.
 */
export function getOrCreateDaemonToken(): string {
  const existing = readDaemonToken();
  if (existing) return existing;

  if (!fs.existsSync(DEFAULT_VAULT_DIR)) {
    fs.mkdirSync(DEFAULT_VAULT_DIR, { recursive: true, mode: 0o700 });
  }
  const token = crypto.randomBytes(32).toString('hex');
  // Write atomically (temp file + rename) so a concurrent first-time reader
  // from another process never observes a partially-written token file.
  const tmpPath = `${DAEMON_TOKEN_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, token, { mode: 0o600 });
  try {
    fs.renameSync(tmpPath, DAEMON_TOKEN_PATH);
  } catch {
    // Another process won the race and created it first; use theirs.
    try { fs.unlinkSync(tmpPath); } catch {}
    const winner = readDaemonToken();
    if (winner) return winner;
  }
  try {
    fs.chmodSync(DAEMON_TOKEN_PATH, 0o600);
  } catch {}
  return readDaemonToken() || token;
}

/** Reads the token from disk, or null if the daemon hasn't created one yet. */
export function readDaemonToken(): string | null {
  try {
    return fs.readFileSync(DAEMON_TOKEN_PATH, 'utf-8').trim() || null;
  } catch {
    return null;
  }
}

/** Constant-time comparison to avoid leaking the token via timing. */
export function isValidDaemonToken(candidate: unknown): boolean {
  if (typeof candidate !== 'string' || !candidate) return false;
  const expected = readDaemonToken();
  if (!expected) return false;
  const a = Buffer.from(candidate, 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
