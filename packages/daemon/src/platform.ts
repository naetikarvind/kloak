/**
 * Kloak Daemon — Platform Utilities
 * Cross-platform abstractions for OS-specific operations & Core Helper startup registration.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import * as net from 'node:net';
import * as childProcess from 'node:child_process';

export const IS_WINDOWS = process.platform === 'win32';
export const IS_MACOS = process.platform === 'darwin';
export const IS_LINUX = process.platform === 'linux';

export const HELPER_LAUNCHD_LABEL = 'com.kloak.helper';
export const HELPER_SYSTEMD_UNIT = 'kloak-helper.service';
export const DEFAULT_IPC_PORT = 53152;

export interface HelperRuntimeStatus {
  platform: NodeJS.Platform;
  isInstalled: boolean;
  isAutoStartEnabled: boolean;
  isRunning: boolean;
  socketPath: string;
  tcpPort: number;
  serviceFilePath: string;
  helperBinaryPath: string | null;
}

/**
 * Returns the platform-appropriate IPC path.
 * - Windows: Named Pipe path
 * - macOS/Linux: Unix Domain Socket path
 */
export function getIpcPath(vaultDir: string): string {
  if (IS_WINDOWS) return '\\\\.\\pipe\\kloak';
  return path.join(vaultDir, 'kloak.sock');
}

export function getMacOSHelperCandidates(homeDir: string = os.homedir()): string[] {
  return [
    path.join(homeDir, 'Library', 'Application Support', 'Kloak', 'KloakHelper.app'),
    '/Applications/Kloak.app/Contents/Helpers/KloakHelper.app',
    '/Applications/KloakHelper.app'
  ];
}

export function findInstalledMacOSHelperApp(homeDir: string = os.homedir()): string | null {
  for (const appBundle of getMacOSHelperCandidates(homeDir)) {
    const execPath = path.join(appBundle, 'Contents', 'MacOS', 'KloakHelper');
    if (fs.existsSync(execPath)) {
      return appBundle;
    }
  }
  return null;
}

export function generateMacOSLaunchAgentPlist(
  executablePath: string,
  logsDir: string,
  workingDir: string,
  runAtLoad: boolean = true
): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const flag = runAtLoad ? '<true/>' : '<false/>';
  const logFile = path.join(logsDir, 'kloak-helper.log');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>Label</key>
\t<string>${HELPER_LAUNCHD_LABEL}</string>
\t<key>ProgramArguments</key>
\t<array>
\t\t<string>${esc(executablePath)}</string>
\t</array>
\t<key>RunAtLoad</key>
\t${flag}
\t<key>KeepAlive</key>
\t${flag}
\t<key>ProcessType</key>
\t<string>Interactive</string>
\t<key>LimitLoadToSessionType</key>
\t<string>Aqua</string>
\t<key>WorkingDirectory</key>
\t<string>${esc(workingDir)}</string>
\t<key>StandardOutPath</key>
\t<string>${esc(logFile)}</string>
\t<key>StandardErrorPath</key>
\t<string>${esc(logFile)}</string>
</dict>
</plist>
`;
}

export function generateLinuxSystemdService(nodeExec: string, daemonEntry: string, vaultDir: string): string {
  return `[Unit]
Description=Kloak Core Background Helper Daemon
After=graphical-session.target

[Service]
Type=simple
ExecStart="${nodeExec}" "${daemonEntry}"
Environment=KLOAK_VAULT_DIR=${vaultDir}
Restart=always
RestartSec=2

[Install]
WantedBy=default.target
`;
}

export function probeIpcHelper(vaultDir: string, timeoutMs: number = 500): Promise<boolean> {
  return new Promise((resolve) => {
    const socketPath = getIpcPath(vaultDir);
    const tryTcp = () => {
      const tcpClient = net.createConnection({ host: '127.0.0.1', port: DEFAULT_IPC_PORT });
      let done = false;
      tcpClient.setTimeout(timeoutMs);
      tcpClient.on('connect', () => {
        tcpClient.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'daemon.ping', params: {} }) + '\n');
      });
      tcpClient.on('data', () => {
        if (!done) {
          done = true;
          tcpClient.destroy();
          resolve(true);
        }
      });
      tcpClient.on('error', () => {
        if (!done) {
          done = true;
          tcpClient.destroy();
          resolve(false);
        }
      });
      tcpClient.on('timeout', () => {
        if (!done) {
          done = true;
          tcpClient.destroy();
          resolve(false);
        }
      });
    };

    if (!IS_WINDOWS && fs.existsSync(socketPath)) {
      const udsClient = net.createConnection(socketPath);
      let done = false;
      udsClient.setTimeout(timeoutMs);
      udsClient.on('connect', () => {
        udsClient.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'daemon.ping', params: {} }) + '\n');
      });
      udsClient.on('data', () => {
        if (!done) {
          done = true;
          udsClient.destroy();
          resolve(true);
        }
      });
      udsClient.on('error', () => {
        if (!done) {
          done = true;
          udsClient.destroy();
          tryTcp();
        }
      });
      udsClient.on('timeout', () => {
        if (!done) {
          done = true;
          udsClient.destroy();
          tryTcp();
        }
      });
      return;
    }

    tryTcp();
  });
}

export function getHelperServicePaths(homeDir: string = os.homedir(), vaultDir?: string) {
  const vDir = vaultDir || path.join(homeDir, '.kloak');
  if (IS_MACOS) {
    return {
      serviceFilePath: path.join(homeDir, 'Library', 'LaunchAgents', `${HELPER_LAUNCHD_LABEL}.plist`),
      vaultDir: vDir,
      logsDir: path.join(vDir, 'logs'),
      socketPath: path.join(vDir, 'kloak.sock')
    };
  }
  if (IS_LINUX) {
    return {
      serviceFilePath: path.join(homeDir, '.config', 'systemd', 'user', HELPER_SYSTEMD_UNIT),
      vaultDir: vDir,
      logsDir: path.join(vDir, 'logs'),
      socketPath: path.join(vDir, 'kloak.sock')
    };
  }
  return {
    serviceFilePath: 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\KloakHelper',
    vaultDir: vDir,
    logsDir: path.join(vDir, 'logs'),
    socketPath: getIpcPath(vDir)
  };
}

export async function getHelperStatus(homeDir: string = os.homedir(), daemonEntry?: string): Promise<HelperRuntimeStatus> {
  const paths = getHelperServicePaths(homeDir);
  const running = await probeIpcHelper(paths.vaultDir, 500);

  if (IS_MACOS) {
    const appBundle = findInstalledMacOSHelperApp(homeDir);
    const execPath = appBundle ? path.join(appBundle, 'Contents', 'MacOS', 'KloakHelper') : (daemonEntry ?? null);
    let autoStart = false;
    if (fs.existsSync(paths.serviceFilePath)) {
      const content = fs.readFileSync(paths.serviceFilePath, 'utf-8');
      autoStart = content.includes('<key>RunAtLoad</key>') && !content.match(/<key>RunAtLoad<\/key>\s*<false\/>/);
    }
    return {
      platform: process.platform,
      isInstalled: Boolean(appBundle) || fs.existsSync(paths.serviceFilePath),
      isAutoStartEnabled: autoStart,
      isRunning: running,
      socketPath: paths.socketPath,
      tcpPort: DEFAULT_IPC_PORT,
      serviceFilePath: paths.serviceFilePath,
      helperBinaryPath: execPath
    };
  }

  if (IS_LINUX) {
    const installed = fs.existsSync(paths.serviceFilePath);
    return {
      platform: process.platform,
      isInstalled: installed,
      isAutoStartEnabled: installed,
      isRunning: running,
      socketPath: paths.socketPath,
      tcpPort: DEFAULT_IPC_PORT,
      serviceFilePath: paths.serviceFilePath,
      helperBinaryPath: daemonEntry ?? null
    };
  }

  let regEnabled = false;
  if (IS_WINDOWS) {
    try {
      childProcess.execSync('reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v KloakHelper', { stdio: 'ignore' });
      regEnabled = true;
    } catch {
      regEnabled = false;
    }
  }
  return {
    platform: process.platform,
    isInstalled: regEnabled,
    isAutoStartEnabled: regEnabled,
    isRunning: running,
    socketPath: paths.socketPath,
    tcpPort: DEFAULT_IPC_PORT,
    serviceFilePath: paths.serviceFilePath,
    helperBinaryPath: daemonEntry ?? null
  };
}

export async function installHelperAutoStart(daemonEntry: string, homeDir: string = os.homedir()): Promise<HelperRuntimeStatus> {
  const paths = getHelperServicePaths(homeDir);
  fs.mkdirSync(paths.vaultDir, { recursive: true, mode: 0o700 });
  fs.mkdirSync(paths.logsDir, { recursive: true, mode: 0o700 });

  if (IS_MACOS) {
    const appSupportHelper = path.join(homeDir, 'Library', 'Application Support', 'Kloak', 'KloakHelper.app');
    const sourceApp = findInstalledMacOSHelperApp(homeDir);
    let execPath = path.join(appSupportHelper, 'Contents', 'MacOS', 'KloakHelper');

    if (sourceApp && sourceApp !== appSupportHelper) {
      fs.mkdirSync(path.dirname(appSupportHelper), { recursive: true });
      try {
        childProcess.execSync(`rm -rf "${appSupportHelper}" && ditto "${sourceApp}" "${appSupportHelper}"`, { stdio: 'ignore' });
      } catch {}
    }

    if (!fs.existsSync(execPath)) {
      // Fallback for CLI-only environments where KloakHelper.app is not installed
      execPath = daemonEntry;
    }

    const argsBinary = execPath === daemonEntry ? `${process.execPath}` : execPath;
    const plist = execPath === daemonEntry
      ? generateMacOSLaunchAgentPlist(argsBinary, paths.logsDir, paths.vaultDir, true).replace(
          `<string>${argsBinary}</string>`,
          `<string>${argsBinary}</string>\n\t\t<string>${daemonEntry}</string>`
        )
      : generateMacOSLaunchAgentPlist(execPath, paths.logsDir, paths.vaultDir, true);

    fs.mkdirSync(path.dirname(paths.serviceFilePath), { recursive: true });
    fs.writeFileSync(paths.serviceFilePath, plist, 'utf-8');

    const uid = typeof process.getuid === 'function' ? process.getuid() : '';
    try {
      childProcess.execSync(`launchctl bootout gui/${uid}/${HELPER_LAUNCHD_LABEL} 2>/dev/null || true`, { stdio: 'ignore' });
      childProcess.execSync(`launchctl bootstrap gui/${uid} "${paths.serviceFilePath}"`, { stdio: 'ignore' });
      childProcess.execSync(`launchctl kickstart -k gui/${uid}/${HELPER_LAUNCHD_LABEL}`, { stdio: 'ignore' });
    } catch {
      try {
        childProcess.execSync(`launchctl load -w "${paths.serviceFilePath}"`, { stdio: 'ignore' });
      } catch {}
    }
  } else if (IS_LINUX) {
    fs.mkdirSync(path.dirname(paths.serviceFilePath), { recursive: true });
    fs.writeFileSync(paths.serviceFilePath, generateLinuxSystemdService(process.execPath, daemonEntry, paths.vaultDir), 'utf-8');
    try {
      childProcess.execSync(`systemctl --user daemon-reload && systemctl --user enable --now ${HELPER_SYSTEMD_UNIT}`, { stdio: 'ignore' });
    } catch {
      const child = childProcess.spawn(process.execPath, [daemonEntry], {
        detached: true,
        stdio: 'ignore',
        env: { ...process.env, KLOAK_VAULT_DIR: paths.vaultDir }
      });
      child.unref();
    }
  } else if (IS_WINDOWS) {
    const cmd = `\\"${process.execPath}\\" \\"${daemonEntry}\\"`;
    try {
      childProcess.execSync(`reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v KloakHelper /t REG_SZ /d "${cmd}" /f`, { stdio: 'ignore' });
    } catch {}
    const child = childProcess.spawn(process.execPath, [daemonEntry], {
      detached: true,
      stdio: 'ignore',
      env: { ...process.env, KLOAK_VAULT_DIR: paths.vaultDir }
    });
    child.unref();
  }

  return getHelperStatus(homeDir, daemonEntry);
}

export async function uninstallHelperAutoStart(homeDir: string = os.homedir()): Promise<void> {
  const paths = getHelperServicePaths(homeDir);
  if (IS_MACOS) {
    const uid = typeof process.getuid === 'function' ? process.getuid() : '';
    try {
      childProcess.execSync(`launchctl bootout gui/${uid}/${HELPER_LAUNCHD_LABEL} 2>/dev/null || launchctl unload -w "${paths.serviceFilePath}" 2>/dev/null || true`, { stdio: 'ignore' });
    } catch {}
    if (fs.existsSync(paths.serviceFilePath)) fs.unlinkSync(paths.serviceFilePath);
  } else if (IS_LINUX) {
    try {
      childProcess.execSync(`systemctl --user disable --now ${HELPER_SYSTEMD_UNIT} 2>/dev/null || true`, { stdio: 'ignore' });
    } catch {}
    if (fs.existsSync(paths.serviceFilePath)) fs.unlinkSync(paths.serviceFilePath);
  } else if (IS_WINDOWS) {
    try {
      childProcess.execSync('reg delete "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v KloakHelper /f', { stdio: 'ignore' });
    } catch {}
  }
}

/**
 * Stub for Windows Hello / biometric unlock.
 * On Windows, this would call Windows.Security.Credentials.UI.UserConsentVerifier.
 * Returns false on non-Windows platforms (biometrics handled by macOS app).
 */
export async function requestWindowsHelloVerification(): Promise<boolean> {
  if (!IS_WINDOWS) return false;
  console.warn('[Platform] Windows Hello not yet implemented — falling back to password auth');
  return false;
}

/**
 * Sets the application to run at Windows startup via registry.
 */
export function setWindowsAutoStart(appPath: string, enabled: boolean): void {
  if (!IS_WINDOWS) return;
  const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
  try {
    if (enabled) {
      childProcess.execSync(`reg add "${key}" /v Kloak /t REG_SZ /d "${appPath}" /f`, { stdio: 'ignore' });
    } else {
      childProcess.execSync(`reg delete "${key}" /v Kloak /f`, { stdio: 'ignore' });
    }
  } catch {
    // Ignore registry errors
  }
}
