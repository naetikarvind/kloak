/**
 * Kloak Raycast Extension — IPC Client
 * Connects directly to the local Kloak Daemon via secure Unix domain socket (~/.kloak/kloak.sock).
 */

import * as net from 'node:net';
import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs';

const SOCKET_PATH = path.join(os.homedir(), '.kloak', 'kloak.sock');
const TCP_PORT = 53152;
const TCP_HOST = '127.0.0.1';
const TOKEN_PATH = path.join(os.homedir(), '.kloak', 'daemon.token');

/** The daemon auth token, read from disk (same machine, same user as the daemon). */
function readDaemonToken(): string | null {
  try {
    return fs.readFileSync(TOKEN_PATH, 'utf-8').trim() || null;
  } catch {
    return null;
  }
}

export interface CardDetails {
  cardholderName?: string;
  number?: string;
  brand?: string;
  expMonth?: string;
  expYear?: string;
  cvv?: string;
  billingAddress?: string;
}

export interface IdentityDetails {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address1?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  dateOfBirth?: string;
  passportNumber?: string;
  ssn?: string;
}

export interface AliasDetails {
  aliasEmail?: string;
  forwardTo?: string;
  provider?: string;
}

export interface AuthenticatorDetails {
  issuer?: string;
  type?: 'totp' | 'hotp';
  algorithm?: 'SHA1' | 'SHA256' | 'SHA512' | string;
  digits?: number;
  period?: number;
  counter?: number;
}

export interface CustomField {
  id: string;
  name: string;
  value: string;
  type?: string;
}

export interface KloakItem {
  id: string;
  type: 'login' | 'secure_note' | 'card' | 'identity' | 'email_alias' | 'authenticator';
  title: string;
  username?: string;
  password?: string;
  urls: string[];
  notes?: string;
  totpSecret?: string;
  card?: CardDetails;
  identity?: IdentityDetails;
  alias?: AliasDetails;
  authenticatorDetails?: AuthenticatorDetails;
  customFields?: CustomField[];
  favorite?: boolean;
  trashed?: boolean;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

function tryConnect<T>(isTcp: boolean, method: string, params: any): Promise<T> {
  return new Promise((resolve, reject) => {
    const client = isTcp
      ? net.createConnection({ host: TCP_HOST, port: TCP_PORT })
      : net.createConnection(SOCKET_PATH);
    let buffer = '';

    client.on('connect', () => {
      const token = readDaemonToken();
      const authedParams = method === 'daemon.ping' || !token ? params : { ...params, token };
      const payload = JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method,
        params: authedParams
      });
      client.write(payload + '\n');
    });

    client.on('data', (chunk) => {
      buffer += chunk.toString('utf-8');
      if (buffer.includes('\n')) {
        try {
          const res = JSON.parse(buffer.trim());
          client.end();
          if (res.error) reject(new Error(res.error.message));
          else resolve(res.result);
        } catch (e) {
          client.end();
          reject(e);
        }
      }
    });

    client.on('error', (err) => {
      client.destroy();
      reject(err);
    });

    client.setTimeout(3500, () => {
      client.destroy();
      reject(new Error('Connection timed out'));
    });
  });
}

export async function requestDaemon<T = any>(method: string, params: any = {}): Promise<T> {
  try {
    return await tryConnect<T>(false, method, params);
  } catch (_socketErr) {
    try {
      return await tryConnect<T>(true, method, params);
    } catch (_tcpErr: any) {
      throw new Error(`Could not connect to Kloak Daemon. Please make sure the Kloak app is running and unlocked.`);
    }
  }
}

export async function autofillActiveApp(
  item: KloakItem,
  mode: 'all' | 'usernameOnly' | 'passwordOnly' = 'all'
): Promise<{ success: boolean; message?: string }> {
  return await requestDaemon('vault.autofill', {
    id: item.id,
    username: item.username,
    password: item.password,
    mode
  });
}
