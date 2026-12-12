/**
 * Kloak Daemon — IPC Socket Server
 * Provides Unix Domain Socket (macOS/Linux), Windows Named Pipe, and TCP fallback
 * server for Raycast, CLI, and apps.
 */

import * as net from 'node:net';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { VaultManager, DEFAULT_VAULT_DIR } from '@kloak/core';
import { generateTotp, generatePassword, generatePassphrase, evaluatePasswordStrength } from '@kloak/core';
import { getOrCreateDaemonToken, isValidDaemonToken } from '@kloak/core';
import { LanSyncServer } from '../sync/lan-sync-server.js';

export const SOCKET_PATH = process.platform === 'win32'
  ? '\\\\.\\pipe\\kloak'
  : path.join(DEFAULT_VAULT_DIR, 'kloak.sock');
export const TCP_PORT = 53152;
export const TCP_HOST = '127.0.0.1';

export interface JsonRpcRequest {
  jsonrpc?: '2.0';
  id?: string | number;
  method: string;
  params?: any;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id?: string | number | null;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export class IpcSocketServer {
  private vaultManager: VaultManager;
  private unixServer: net.Server | null = null;
  private tcpServer: net.Server | null = null;
  public readonly lanSyncServer: LanSyncServer;

  constructor(vaultManager: VaultManager, lanSyncServer?: LanSyncServer) {
    this.vaultManager = vaultManager;
    this.lanSyncServer = lanSyncServer || new LanSyncServer(vaultManager);
  }

  public start(): Promise<void> {
    return new Promise((resolve) => {
      // Ensure socket directory exists (not needed for Windows Named Pipes)
      if (process.platform !== 'win32') {
        if (!fs.existsSync(DEFAULT_VAULT_DIR)) {
          fs.mkdirSync(DEFAULT_VAULT_DIR, { recursive: true, mode: 0o700 });
        }

        // Cleanup existing socket file if orphaned
        if (fs.existsSync(SOCKET_PATH)) {
          try {
            fs.unlinkSync(SOCKET_PATH);
          } catch {}
        }
      }

      // Generate the per-install auth token before accepting connections.
      getOrCreateDaemonToken();

      // Start Unix Domain Socket (macOS/Linux) or Windows Named Pipe
      this.unixServer = net.createServer((socket) => this.handleClient(socket));
      this.unixServer.listen(SOCKET_PATH, () => {
        // chmod is only meaningful for Unix Domain Socket files, not Named Pipes
        if (process.platform !== 'win32') {
          try {
            fs.chmodSync(SOCKET_PATH, 0o600);
          } catch {}
        }
        const ipcKind = process.platform === 'win32' ? 'Named Pipe' : 'Unix Socket';
        console.log(`[Kloak Daemon] ${ipcKind} IPC listening at ${SOCKET_PATH}`);
      });

      // Start Localhost TCP fallback
      this.tcpServer = net.createServer((socket) => this.handleClient(socket));
      this.tcpServer.listen(TCP_PORT, TCP_HOST, () => {
        console.log(`[Kloak Daemon] Localhost TCP IPC listening at ${TCP_HOST}:${TCP_PORT}`);
        resolve();
      });

      const ipcKind = process.platform === 'win32' ? 'Named Pipe' : 'Unix Socket';
      this.unixServer.on('error', (err) => {
        console.error(`[Kloak Daemon] ${ipcKind} error:`, err.message);
      });

      this.tcpServer.on('error', (err) => {
        console.error('[Kloak Daemon] TCP Socket error:', err.message);
      });
    });
  }

  public stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.unixServer) {
        this.unixServer.close();
        // Named Pipes on Windows are not backed by files; only clean up on Unix
        if (process.platform !== 'win32' && fs.existsSync(SOCKET_PATH)) {
          try { fs.unlinkSync(SOCKET_PATH); } catch {}
        }
      }
      if (this.tcpServer) {
        this.tcpServer.close();
      }
      resolve();
    });
  }

  private handleClient(socket: net.Socket): void {
    let buffer = '';

    socket.on('data', async (chunk) => {
      buffer += chunk.toString('utf-8');

      // Check for HTTP pre-flight OPTIONS request
      if (buffer.startsWith('OPTIONS ')) {
        const corsResponse =
          'HTTP/1.1 204 No Content\r\n' +
          'Access-Control-Allow-Origin: *\r\n' +
          'Access-Control-Allow-Methods: POST, GET, OPTIONS\r\n' +
          'Access-Control-Allow-Headers: *\r\n' +
          'Access-Control-Allow-Private-Network: true\r\n' +
          'Content-Length: 0\r\n' +
          'Connection: close\r\n\r\n';
        socket.write(corsResponse, () => socket.end());
        buffer = '';
        return;
      }

      // Check for HTTP POST request (e.g. from browser extension direct fetch to /rpc)
      if (buffer.startsWith('POST ')) {
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) return; // Wait for complete HTTP headers
        const headers = buffer.slice(0, headerEnd);
        const match = headers.match(/content-length:\s*(\d+)/i);
        const contentLength = match ? parseInt(match[1], 10) : 0;
        const bodyStart = headerEnd + 4;
        if (buffer.length < bodyStart + contentLength) return; // Wait for complete body
        const body = buffer.slice(bodyStart, bodyStart + contentLength);
        buffer = buffer.slice(bodyStart + contentLength);

        try {
          const request: JsonRpcRequest = JSON.parse(body);
          const response = await this.dispatch(request);
          const respStr = JSON.stringify(response);
          const httpResp =
            'HTTP/1.1 200 OK\r\n' +
            'Content-Type: application/json\r\n' +
            'Access-Control-Allow-Origin: *\r\n' +
            'Access-Control-Allow-Methods: POST, GET, OPTIONS\r\n' +
            'Access-Control-Allow-Headers: *\r\n' +
            'Access-Control-Allow-Private-Network: true\r\n' +
            `Content-Length: ${Buffer.byteLength(respStr, 'utf-8')}\r\n` +
            'Connection: close\r\n\r\n' +
            respStr;
          socket.write(httpResp, () => socket.end());
        } catch (err: any) {
          const errObj = { jsonrpc: '2.0', id: null, error: { code: -32700, message: err.message } };
          const errStr = JSON.stringify(errObj);
          const httpResp =
            'HTTP/1.1 400 Bad Request\r\n' +
            'Content-Type: application/json\r\n' +
            'Access-Control-Allow-Origin: *\r\n' +
            'Access-Control-Allow-Private-Network: true\r\n' +
            `Content-Length: ${Buffer.byteLength(errStr, 'utf-8')}\r\n` +
            'Connection: close\r\n\r\n' +
            errStr;
          socket.write(httpResp, () => socket.end());
        }
        return;
      }

      // Process newline-delimited JSON-RPC messages (CLI, native host, apps)
      while (buffer.includes('\n')) {
        const lineEnd = buffer.indexOf('\n');
        const rawMessage = buffer.slice(0, lineEnd).trim();
        buffer = buffer.slice(lineEnd + 1);

        if (!rawMessage) continue;

        try {
          const request: JsonRpcRequest = JSON.parse(rawMessage);
          const response = await this.dispatch(request);
          socket.write(JSON.stringify(response) + '\n');
        } catch (err: any) {
          const errorResponse: JsonRpcResponse = {
            jsonrpc: '2.0',
            id: null,
            error: {
              code: -32700,
              message: `Parse error: ${err.message}`
            }
          };
          socket.write(JSON.stringify(errorResponse) + '\n');
        }
      }
    });

    socket.on('error', () => {
      // Client disconnected abruptly
    });
  }

  public async dispatch(req: JsonRpcRequest): Promise<JsonRpcResponse> {
    const id = req.id ?? null;

    if (req.method !== 'daemon.ping' && !isValidDaemonToken(req.params?.token)) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32001, message: 'Unauthorized: missing or invalid daemon token' }
      };
    }

    try {
      const result = await this.handleMethod(req.method, req.params || {});
      return {
        jsonrpc: '2.0',
        id,
        result
      };
    } catch (err: any) {
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: err.message || 'Internal error'
        }
      };
    }
  }

  private async handleMethod(method: string, params: any): Promise<any> {
    switch (method) {
      case 'daemon.ping':
        return { pong: true, timestamp: Date.now(), version: '1.0.0' };

      case 'vault.status':
        return this.vaultManager.getStatus();

      case 'vault.touch':
      case 'vault.touchActivity':
        if (this.vaultManager.isUnlocked()) {
          this.vaultManager.touchActivity();
        }
        return { success: true };

      case 'vault.create':
        this.vaultManager.createVault(params.masterPassword);
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.unlock':
        this.vaultManager.unlock(params.masterPassword);
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.unlockWithHardwareKey':
        if (!params.hardwareSecret) throw new Error('hardwareSecret is required for vault.unlockWithHardwareKey');
        this.vaultManager.unlockWithHardwareKey(params.hardwareSecret);
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.unlockWithPasswordAndHardware':
        if (!params.masterPassword || !params.hardwareSecret) {
          throw new Error('Both masterPassword and hardwareSecret are required for dual-factor unlock');
        }
        this.vaultManager.unlockWithPasswordAndHardware(params.masterPassword, params.hardwareSecret);
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.registerHardwareKey':
        if (!params.credential || !params.hardwareSecret) {
          throw new Error('credential and hardwareSecret are required for vault.registerHardwareKey');
        }
        this.vaultManager.registerHardwareKey(params.credential, params.hardwareSecret, params.mode, params.masterPassword);
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.removeHardwareKey':
        this.vaultManager.removeHardwareKey();
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.getHardwareKeyConfig':
        return { hardwareKey: this.vaultManager.getHardwareKeyConfig() };

      case 'vault.lock':
        this.vaultManager.lock();
        return { success: true, status: this.vaultManager.getStatus() };

      case 'vault.getItems':
        return this.vaultManager.getItems(Boolean(params.includeTrash));

      case 'vault.getItem': {
        const item = this.vaultManager.getItem(params.id);
        if (!item) throw new Error(`Item ${params.id} not found.`);
        let liveTotp = undefined;
        if (item.totpSecret) {
          try {
            liveTotp = generateTotp(item.totpSecret);
          } catch {}
        }
        return { item, liveTotp };
      }

      case 'vault.addItem':
        return this.vaultManager.addItem(params.item);

      case 'vault.saveItem': {
        const item = params.item || params;
        if (!item || !item.id) {
          throw new Error('Item and Item ID are required for vault.saveItem');
        }
        try {
          return this.vaultManager.updateItem(item.id, item);
        } catch {
          return this.vaultManager.addItem(item);
        }
      }

      case 'vault.updateItem': {
        const id = params.id || params.item?.id;
        const updates = params.updates || params.item;
        if (!id) {
          throw new Error('Item ID is required for vault.updateItem');
        }
        return this.vaultManager.updateItem(id, updates);
      }

      case 'vault.deleteItem':
        this.vaultManager.deleteItem(params.id, Boolean(params.permanent));
        return { success: true };

      case 'vault.restoreItem':
        this.vaultManager.restoreItem(params.id);
        return { success: true };

      case 'vault.search':
        return this.vaultManager.search(params.query || '');

      case 'vault.matchByUrl':
        return this.vaultManager.matchByUrl(params.url || '');

      case 'vault.generateTotp':
        return generateTotp(params.secret, params.options);

      case 'vault.autofill': {
        const { id, username, password, mode } = params || {};
        let user = username;
        let pass = password;
        if (id) {
          const item = this.vaultManager.getItem(id);
          if (item) {
            user = user || item.username;
            pass = pass || item.password;
          }
        }
        if (process.platform === 'darwin') {
          const childProcess = await import('node:child_process');
          const fillMode = mode || 'all';
          if (fillMode === 'all') {
            if (user && pass) {
              const script = `
                set the clipboard to ${JSON.stringify(user)}
                tell application "System Events"
                  keystroke "v" using {command down}
                  delay 0.1
                  key code 48
                  delay 0.1
                end tell
                set the clipboard to ${JSON.stringify(pass)}
                tell application "System Events"
                  keystroke "v" using {command down}
                end tell
              `;
              childProcess.exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
            } else if (pass) {
              const script = `
                set the clipboard to ${JSON.stringify(pass)}
                tell application "System Events"
                  keystroke "v" using {command down}
                end tell
              `;
              childProcess.exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
            } else if (user) {
              const script = `
                set the clipboard to ${JSON.stringify(user)}
                tell application "System Events"
                  keystroke "v" using {command down}
                end tell
              `;
              childProcess.exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
            }
          } else if (fillMode === 'usernameOnly' && user) {
            const script = `
              set the clipboard to ${JSON.stringify(user)}
              tell application "System Events"
                keystroke "v" using {command down}
              end tell
            `;
            childProcess.exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
          } else if (fillMode === 'passwordOnly' && pass) {
            const script = `
              set the clipboard to ${JSON.stringify(pass)}
              tell application "System Events"
                keystroke "v" using {command down}
              end tell
            `;
            childProcess.exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
          }
        }
        return { success: true };
      }

      case 'vault.generatePassword': {
        const password = generatePassword(params.options);
        const strength = evaluatePasswordStrength(password);
        return { password, strength };
      }

      case 'vault.generatePassphrase': {
        const passphrase = generatePassphrase(params.options);
        const strength = evaluatePasswordStrength(passphrase);
        return { passphrase, strength };
      }

      case 'vault.import':
        return this.vaultManager.importData(params.content, params.format, params.options);

      case 'vault.autoMerge':
        return this.vaultManager.autoMergeAllDuplicates();

      case 'vault.getSecurityAudit':
        return this.vaultManager.getSecurityAudit();

      case 'vault.export':
        return this.vaultManager.exportData(params.options);

      case 'vault.getFolders':
        return this.vaultManager.getFolders();

      case 'vault.addFolder':
        return this.vaultManager.addFolder(params.name);

      case 'vault.getSettings':
        return this.vaultManager.getSettings();

      case 'vault.updateSettings':
        return this.vaultManager.updateSettings(params.settings);

      case 'vault.changeMasterPassword':
        this.vaultManager.updateMasterPassword(params.oldPassword, params.newPassword);
        return { success: true };

      case 'shield.inspectUrl': {
        const urlStr = params.url || '';
        let isSuspicious = false;
        let riskScore = 0;
        const reasons: string[] = [];
        try {
          const u = new URL(urlStr);
          const host = u.hostname.toLowerCase();
          if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
            isSuspicious = true;
            riskScore += 45;
            reasons.push('Raw IP address host');
          }
          if (['tk', 'ml', 'ga', 'cf', 'gq', 'top', 'xyz', 'click'].some(tld => host.endsWith('.' + tld))) {
            isSuspicious = true;
            riskScore += 35;
            reasons.push('High-risk top-level domain');
          }
        } catch {}
        return {
          isSuspicious,
          riskScore,
          reasons,
          suggestedAction: isSuspicious ? 'mask_email' : 'safe'
        };
      }

      case 'shield.generateProtectedAlias': {
        const domain = params.domain || 'untrusted-site';
        const clean = domain.replace(/^www\./, '').split('.')[0] || 'site';
        const randomHex = Math.random().toString(36).substring(2, 8);
        const aliasEmail = `protect.${clean}.${randomHex}@shield.kloak.app`;
        const forwardTo = 'naetik.arvind@gmail.com';
        const item = {
          id: `alias-${Date.now()}`,
          type: 'email_alias',
          title: `Shield Alias (${domain})`,
          username: aliasEmail,
          urls: params.url ? [params.url] : [],
          notes: `Kloak Threat Shield: Disposable alias for ${domain}. Emails forwarded to ${forwardTo}.`,
          alias: {
            aliasEmail,
            forwardTo,
            provider: 'Kloak Shield'
          },
          tags: ['Shield', 'Protected Alias']
        };
        try {
          this.vaultManager.addItem(item as any);
        } catch {}
        return {
          aliasEmail,
          forwardTo,
          provider: 'Kloak Shield',
          success: true
        };
      }

      case 'shield.getConnectedAccount':
        return {
          provider: 'google',
          email: 'naetik.arvind@gmail.com',
          shieldEnabled: true,
          autoMaskUntrusted: true
        };

      case 'session.getStatus':
        return this.vaultManager.sessions.getStatus();

      case 'session.reportEvent': {
        const items = this.vaultManager.isUnlocked() ? this.vaultManager.getItems() : [];
        const matchedItem = params.itemId
          ? items.find(i => i.id === params.itemId)
          : items.find(i => (i.urls || []).some(u => u.toLowerCase().includes((params.domain || '').toLowerCase())));
        const settings = this.vaultManager.isUnlocked() ? this.vaultManager.getSettings() : undefined;
        return this.vaultManager.sessions.reportEvent(params, matchedItem, settings);
      }

      case 'session.heartbeat':
        return { session: this.vaultManager.sessions.recordHeartbeat(params.sessionId || '') };

      case 'session.dismissAlert':
        return { dismissed: this.vaultManager.sessions.dismissAlert(params.alertId || '') };

      case 'session.syncActiveTabs':
        return this.vaultManager.sessions.syncActiveTabs(
          Array.isArray(params.activeDomains) ? params.activeDomains : [],
          Array.isArray(params.activeSessionIds) ? params.activeSessionIds : undefined
        );

      case 'session.remove':
        return { removed: this.vaultManager.sessions.removeSession(params.sessionId || '') };

      case 'session.clearAll':
        this.vaultManager.sessions.clearSessions();
        return { cleared: true };

      case 'session.refresh': {
        if (!this.vaultManager.isUnlocked()) throw new Error('Vault is locked');
        const item = this.vaultManager.getItem(params.itemId || '');
        if (!item) throw new Error('Item not found');
        const settings = this.vaultManager.getSettings();
        return await this.vaultManager.sessions.refreshOAuthSession({
          sessionId: params.sessionId || `${params.domain || 'app'}:${item.id}`,
          item,
          settings,
          persistItem: (updated) => {
            this.vaultManager.updateItem(updated.id, updated);
          },
        });
      }

      case 'lan.status':
        return this.lanSyncServer.getStatus();

      case 'lan.startPairing':
        return this.lanSyncServer.startPairingSession(
          typeof params?.ttlMs === 'number' ? params.ttlMs : undefined
        );

      case 'lan.listDevices':
        return this.lanSyncServer.listPairedDevices();

      case 'lan.revokeDevice':
        return { revoked: this.lanSyncServer.revokeDevice(params?.deviceId || '') };

      default:
        throw new Error(`Unknown method: ${method}`);
    }
  }
}
