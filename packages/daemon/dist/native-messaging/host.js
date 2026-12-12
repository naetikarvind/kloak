"use strict";
/**
 * Kloak Daemon — WebExtensions Native Messaging Host
 * Implements standard 32-bit length-prefixed stdin/stdout messaging for Chrome, Brave, Edge, Firefox.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeMessagingHost = exports.NATIVE_HOST_NAME = void 0;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const os = __importStar(require("node:os"));
const net = __importStar(require("node:net"));
const childProcess = __importStar(require("node:child_process"));
const core_1 = require("@kloak/core");
const socket_server_1 = require("../ipc/socket-server");
exports.NATIVE_HOST_NAME = 'app.kloak.native';
const IPC_PORT = 53152;
const SOCKET_PATH = path.join((0, core_1.getDefaultVaultDir)(), 'kloak.sock');
class NativeMessagingHost {
    fallbackVault = null;
    fallbackServer = null;
    getFallbackServer() {
        if (!this.fallbackServer) {
            this.fallbackVault = new core_1.VaultManager();
            this.fallbackServer = new socket_server_1.IpcSocketServer(this.fallbackVault);
        }
        return this.fallbackServer;
    }
    run() {
        let inputBuffer = Buffer.alloc(0);
        process.stdin.on('data', async (chunk) => {
            inputBuffer = Buffer.concat([inputBuffer, chunk]);
            while (inputBuffer.length >= 4) {
                const messageLength = inputBuffer.readUInt32LE(0);
                if (inputBuffer.length < 4 + messageLength) {
                    break;
                }
                const messageBytes = inputBuffer.subarray(4, 4 + messageLength);
                inputBuffer = inputBuffer.subarray(4 + messageLength);
                try {
                    const request = JSON.parse(messageBytes.toString('utf-8'));
                    await this.handleMessage(request);
                }
                catch (err) {
                    this.sendMessage({
                        jsonrpc: '2.0',
                        id: null,
                        error: { code: -32700, message: err.message }
                    });
                }
            }
        });
        process.stdin.on('end', () => {
            process.exit(0);
        });
    }
    async handleMessage(request) {
        // The browser extension can't read local files, so it asks the (trusted,
        // Chrome-launched-only) native host for the daemon auth token once and
        // caches it, for use on its own direct HTTP calls to the daemon.
        if (request.method === 'daemon.getToken') {
            try {
                this.sendMessage({ jsonrpc: '2.0', id: request.id ?? null, result: { token: (0, core_1.getOrCreateDaemonToken)() } });
            }
            catch (err) {
                this.sendMessage({ jsonrpc: '2.0', id: request.id ?? null, error: { code: -32000, message: err.message } });
            }
            return;
        }
        // Native messaging is itself a trusted channel (Chrome only launches this
        // host for extension IDs in the manifest's allowed_origins), so inject
        // the auth token on the extension's behalf before relaying its request.
        const authedRequest = this.withToken(request);
        // 1. Try to forward to running desktop app or daemon on 127.0.0.1:53152
        const forwarded = await this.tryForwardToDaemon(authedRequest);
        if (forwarded)
            return;
        // 2. Desktop app is NOT running!
        // Handle the request directly using VaultManager and IpcSocketServer
        try {
            const server = this.getFallbackServer();
            const response = await server.dispatch(authedRequest);
            this.sendMessage(response);
            // In the background, auto-spawn the standalone daemon so port 53152
            // is up for subsequent HTTP requests, Raycast, and CLI
            this.spawnBackgroundDaemon();
        }
        catch (err) {
            this.sendMessage({
                jsonrpc: '2.0',
                id: request.id ?? null,
                error: { code: -32000, message: err.message || 'Vault operation failed' }
            });
        }
    }
    withToken(request) {
        if (request.method === 'daemon.ping')
            return request;
        return { ...request, params: { ...(request.params || {}), token: (0, core_1.getOrCreateDaemonToken)() } };
    }
    tryConnectTransport(useSocket, request) {
        return new Promise((resolve) => {
            if (useSocket && (process.platform === 'win32' || !fs.existsSync(SOCKET_PATH))) {
                resolve(false);
                return;
            }
            const client = useSocket
                ? net.createConnection(SOCKET_PATH)
                : net.createConnection(IPC_PORT, '127.0.0.1');
            let responseData = '';
            let isResolved = false;
            client.setTimeout(30000);
            client.on('connect', () => {
                client.write(JSON.stringify(request) + '\n');
            });
            client.on('data', (data) => {
                responseData += data.toString();
                const nlIdx = responseData.indexOf('\n');
                if (nlIdx !== -1 || responseData.trim().endsWith('}')) {
                    try {
                        const payload = nlIdx !== -1 ? responseData.slice(0, nlIdx) : responseData;
                        const parsed = JSON.parse(payload);
                        this.sendMessage(parsed);
                        client.destroy();
                        if (!isResolved) {
                            isResolved = true;
                            resolve(true);
                        }
                    }
                    catch {
                        // Wait for full JSON payload
                    }
                }
            });
            client.on('error', () => {
                client.destroy();
                if (!isResolved) {
                    isResolved = true;
                    resolve(false);
                }
            });
            client.on('timeout', () => {
                client.destroy();
                if (!isResolved) {
                    isResolved = true;
                    resolve(false);
                }
            });
        });
    }
    async tryForwardToDaemon(request) {
        if (await this.tryConnectTransport(true, request)) {
            return true;
        }
        return this.tryConnectTransport(false, request);
    }
    spawnBackgroundDaemon() {
        // On macOS, launch ONLY the headless Core Helper (KloakHelper.app) or LaunchAgent —
        // never open the full Kloak.app GUI window just to service a browser extension request.
        if (process.platform === 'darwin') {
            const uid = typeof process.getuid === 'function' ? process.getuid() : '';
            const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', 'com.kloak.helper.plist');
            if (fs.existsSync(plistPath)) {
                try {
                    childProcess.spawn('launchctl', ['kickstart', `gui/${uid}/com.kloak.helper`], {
                        detached: true,
                        stdio: 'ignore'
                    }).unref();
                    return;
                }
                catch { }
            }
            const helperCandidates = [
                path.join(os.homedir(), 'Library', 'Application Support', 'Kloak', 'KloakHelper.app'),
                '/Applications/Kloak.app/Contents/Helpers/KloakHelper.app',
                '/Applications/KloakHelper.app'
            ];
            for (const helperApp of helperCandidates) {
                if (fs.existsSync(helperApp)) {
                    try {
                        childProcess.spawn('open', ['-gj', helperApp], { detached: true, stdio: 'ignore' }).unref();
                    }
                    catch { }
                    return;
                }
            }
        }
        try {
            const daemonScript = path.resolve(__dirname, '../index.js');
            if (fs.existsSync(daemonScript)) {
                const child = childProcess.spawn(process.execPath, [daemonScript], {
                    detached: true,
                    stdio: 'ignore',
                    env: { ...process.env, KLOAK_VAULT_DIR: (0, core_1.getDefaultVaultDir)() }
                });
                child.unref();
            }
        }
        catch { }
    }
    sendMessage(msg) {
        const jsonStr = JSON.stringify(msg);
        const msgBuffer = Buffer.from(jsonStr, 'utf-8');
        const headerBuffer = Buffer.alloc(4);
        headerBuffer.writeUInt32LE(msgBuffer.length, 0);
        process.stdout.write(Buffer.concat([headerBuffer, msgBuffer]));
    }
    static installManifests(extensionIds = ['gikdgameggdmlfnchmeejfmhdgfbmfcl', 'hajgkgmajepndkhjhcgjenjnfojlphod']) {
        const installedPaths = [];
        const hostScriptPath = path.resolve(__dirname, '../../dist/native-messaging/host.js');
        const nodePath = process.execPath;
        const vaultDir = (0, core_1.getDefaultVaultDir)();
        if (!fs.existsSync(vaultDir)) {
            fs.mkdirSync(vaultDir, { recursive: true, mode: 0o700 });
        }
        // Generate a platform-appropriate wrapper script (.cmd on Windows, .sh elsewhere)
        const isWindows = process.platform === 'win32';
        const wrapperScriptExt = isWindows ? '.cmd' : '.sh';
        const wrapperScriptPath = path.join(vaultDir, `kloak-native-bridge${wrapperScriptExt}`);
        const wrapperScript = isWindows
            ? `@echo off\r\n"${nodePath}" "${hostScriptPath}" %*\r\n`
            : `#!/bin/sh\nexport PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.nvm/versions/node/$(ls $HOME/.nvm/versions/node 2>/dev/null | tail -n 1)/bin:$PATH"\nNODE_BIN="$(which node 2>/dev/null || echo "${nodePath}")"\nexec "$NODE_BIN" "${hostScriptPath}" "$@"\n`;
        const wrapperMode = isWindows ? undefined : 0o755;
        fs.writeFileSync(wrapperScriptPath, wrapperScript, isWindows ? { encoding: 'utf-8' } : { mode: wrapperMode });
        if (!isWindows) {
            try {
                fs.chmodSync(wrapperScriptPath, 0o755);
            }
            catch { }
        }
        const allExtensionIds = Array.from(new Set([
            'gikdgameggdmlfnchmeejfmhdgfbmfcl', // Unpacked / dev extension ID
            'hajgkgmajepndkhjhcgjenjnfojlphod', // Official Chrome Web Store ID
            ...extensionIds
        ]));
        const chromeManifest = {
            name: exports.NATIVE_HOST_NAME,
            description: 'Kloak Password Manager Native Messaging Host',
            path: wrapperScriptPath,
            type: 'stdio',
            allowed_origins: [
                ...allExtensionIds.map(id => `chrome-extension://${id}/`)
            ]
        };
        const firefoxManifest = {
            name: exports.NATIVE_HOST_NAME,
            description: 'Kloak Password Manager Native Messaging Host',
            path: wrapperScriptPath,
            type: 'stdio',
            allowed_extensions: ['kloak@passwords.app', 'kloak-extension@local']
        };
        // --- Windows: AppData NativeMessagingHosts directories + Registry entries ---
        if (process.platform === 'win32') {
            const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
            const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
            const windowsTargetDirs = [
                {
                    dir: path.join(localAppData, 'Google', 'Chrome', 'User Data', 'NativeMessagingHosts'),
                    manifest: chromeManifest,
                    browser: 'chrome'
                },
                {
                    dir: path.join(localAppData, 'BraveSoftware', 'Brave-Browser', 'User Data', 'NativeMessagingHosts'),
                    manifest: chromeManifest,
                    browser: 'brave'
                },
                {
                    dir: path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'NativeMessagingHosts'),
                    manifest: chromeManifest,
                    browser: 'edge'
                },
                {
                    dir: path.join(appData, 'Opera Software', 'Opera Stable', 'NativeMessagingHosts'),
                    manifest: chromeManifest,
                    browser: 'opera'
                },
                {
                    dir: path.join(appData, 'Opera Software', 'Opera GX Stable', 'NativeMessagingHosts'),
                    manifest: chromeManifest,
                    browser: 'opera-gx'
                },
                {
                    dir: path.join(appData, 'Mozilla', 'NativeMessagingHosts'),
                    manifest: firefoxManifest,
                    browser: 'firefox'
                }
            ];
            for (const target of windowsTargetDirs) {
                try {
                    if (!fs.existsSync(target.dir))
                        fs.mkdirSync(target.dir, { recursive: true });
                    const manifestPath = path.join(target.dir, `${exports.NATIVE_HOST_NAME}.json`);
                    fs.writeFileSync(manifestPath, JSON.stringify(target.manifest, null, 2));
                    installedPaths.push(manifestPath);
                    // Register in Windows Registry for Chromium browsers
                    if (target.browser !== 'firefox') {
                        const regBase = target.browser === 'edge'
                            ? 'Microsoft\\Edge'
                            : target.browser === 'brave'
                                ? 'BraveSoftware\\Brave-Browser'
                                : 'Google\\Chrome';
                        const regKey = `HKCU\\Software\\${regBase}\\NativeMessagingHosts\\${exports.NATIVE_HOST_NAME}`;
                        try {
                            childProcess.execSync(`reg add "${regKey}" /ve /d "${manifestPath}" /f`, { stdio: 'ignore' });
                        }
                        catch { }
                    }
                }
                catch (err) {
                    console.warn(`Windows: Could not install manifest in ${target.dir}: ${err.message}`);
                }
            }
            return installedPaths;
        }
        // --- macOS / Linux: Library or XDG paths ---
        const targetDirs = [
            { dir: path.join(os.homedir(), 'Library/Application Support/Google/Chrome/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/Microsoft Edge/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/com.operasoftware.Opera/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/com.operasoftware.OperaGX/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/Arc/User Data/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/Chromium/NativeMessagingHosts'), manifest: chromeManifest },
            { dir: path.join(os.homedir(), 'Library/Application Support/Mozilla/NativeMessagingHosts'), manifest: firefoxManifest }
        ];
        for (const target of targetDirs) {
            try {
                if (!fs.existsSync(target.dir)) {
                    fs.mkdirSync(target.dir, { recursive: true });
                }
                const manifestPath = path.join(target.dir, `${exports.NATIVE_HOST_NAME}.json`);
                fs.writeFileSync(manifestPath, JSON.stringify(target.manifest, null, 2));
                installedPaths.push(manifestPath);
            }
            catch (err) {
                console.warn(`Could not install manifest in ${target.dir}: ${err.message}`);
            }
        }
        return installedPaths;
    }
}
exports.NativeMessagingHost = NativeMessagingHost;
if (process.argv[1] && process.argv[1].endsWith('host.js')) {
    const host = new NativeMessagingHost();
    host.run();
}
//# sourceMappingURL=host.js.map