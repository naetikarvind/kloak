import { describe, it, before, after } from 'node:test';
import * as assert from 'node:assert';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { VaultManager, getOrCreateDaemonToken } from '@kloak/core';
import { IpcSocketServer } from '../../daemon/dist/ipc/socket-server.js';
import {
  generateMacOSLaunchAgentPlist,
  generateLinuxSystemdService,
  getHelperServicePaths
} from '../../daemon/dist/platform.js';

describe('Kloak IPC Daemon Protocol', () => {
  const tempDir = path.join(os.tmpdir(), `kloak-ipc-test-${Date.now()}`);
  const tempVaultPath = path.join(tempDir, 'vault.kloak');
  let manager: VaultManager;
  let server: IpcSocketServer;
  let TOKEN: string;

  before(async () => {
    fs.mkdirSync(tempDir, { recursive: true });
    manager = new VaultManager(tempVaultPath);
    manager.createVault('IpcTestPassword123!');
    server = new IpcSocketServer(manager);
    TOKEN = getOrCreateDaemonToken();
  });

  after(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  it('handles daemon.ping method', async () => {
    const res = await server.dispatch({
      jsonrpc: '2.0',
      id: 1,
      method: 'daemon.ping'
    });

    assert.strictEqual(res.result.pong, true);
    assert.strictEqual(res.result.version, '1.0.0');
  });

  it('rejects requests with a missing or invalid daemon token', async () => {
    const missing = await server.dispatch({
      jsonrpc: '2.0',
      id: 100,
      method: 'vault.status'
    });
    assert.ok(missing.error);
    assert.match(missing.error.message, /unauthorized/i);

    const invalid = await server.dispatch({
      jsonrpc: '2.0',
      id: 101,
      method: 'vault.status',
      params: { token: 'not-the-real-token' }
    });
    assert.ok(invalid.error);
    assert.match(invalid.error.message, /unauthorized/i);
  });

  it('handles vault.status method', async () => {
    const res = await server.dispatch({
      jsonrpc: '2.0',
      id: 2,
      method: 'vault.status',
      params: { token: TOKEN }
    });

    assert.strictEqual(res.result.isInitialized, true);
    assert.strictEqual(res.result.isUnlocked, true);
  });

  it('handles vault.addItem and vault.getItems via IPC', async () => {
    const addRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 3,
      method: 'vault.addItem',
      params: {
        token: TOKEN,
        item: {
          type: 'login',
          title: 'Slack',
          username: 'worker@slack.com',
          password: 'SlackPassword456!',
          urls: ['https://slack.com']
        }
      }
    });

    assert.strictEqual(addRes.result.title, 'Slack');

    const getRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 4,
      method: 'vault.getItems',
      params: { token: TOKEN }
    });

    assert.ok(getRes.result.some((i: any) => i.title === 'Slack'));
  });

  it('handles vault.generatePassword and vault.generateTotp', async () => {
    const genRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 5,
      method: 'vault.generatePassword',
      params: { token: TOKEN, options: { length: 25 } }
    });

    assert.strictEqual(genRes.result.password.length, 25);
    assert.ok(genRes.result.strength);

    const totpRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 6,
      method: 'vault.generateTotp',
      params: { token: TOKEN, secret: 'JBSWY3DPEHPK3PXP' }
    });

    assert.strictEqual(totpRes.result.token.length, 6);
  });

  it('handles vault.lock and vault.unlock with master password', async () => {
    // 1. Lock vault
    const lockRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 7,
      method: 'vault.lock',
      params: { token: TOKEN }
    });
    assert.strictEqual(lockRes.result.success, true);
    assert.strictEqual(lockRes.result.status.isUnlocked, false);

    // 2. Status reflects locked
    const statusRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 8,
      method: 'vault.status',
      params: { token: TOKEN }
    });
    assert.strictEqual(statusRes.result.isUnlocked, false);

    // 3. Unlock with wrong password fails
    const failRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 9,
      method: 'vault.unlock',
      params: { token: TOKEN, masterPassword: 'WrongPassword999!' }
    });
    assert.ok(failRes.error);
    assert.match(failRes.error.message, /master password incorrect/i);

    // 4. Unlock with correct master password succeeds
    const unlockRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 10,
      method: 'vault.unlock',
      params: { token: TOKEN, masterPassword: 'IpcTestPassword123!' }
    });
    assert.strictEqual(unlockRes.result.success, true);
    assert.strictEqual(unlockRes.result.status.isUnlocked, true);

    // 5. Items are accessible again
    const itemsRes = await server.dispatch({
      jsonrpc: '2.0',
      id: 11,
      method: 'vault.getItems',
      params: { token: TOKEN }
    });
    assert.ok(Array.isArray(itemsRes.result));
    assert.ok(itemsRes.result.some((i: any) => i.title === 'Slack'));
  });

  it('generates valid system startup LaunchAgent and systemd configs for Core helper', () => {
    const plist = generateMacOSLaunchAgentPlist(
      '/Users/tester/Library/Application Support/Kloak/KloakHelper.app/Contents/MacOS/KloakHelper',
      '/Users/tester/.kloak/logs',
      '/Users/tester/.kloak',
      true
    );
    assert.ok(plist.includes('<string>com.kloak.helper</string>'));
    assert.ok(plist.includes('<key>RunAtLoad</key>\n\t<true/>'));
    assert.ok(plist.includes('<key>KeepAlive</key>\n\t<true/>'));
    assert.ok(plist.includes('<string>Aqua</string>'));

    const systemd = generateLinuxSystemdService(
      '/usr/local/bin/node',
      '/opt/kloak/daemon/dist/index.js',
      '/home/tester/.kloak'
    );
    assert.ok(systemd.includes('ExecStart="/usr/local/bin/node" "/opt/kloak/daemon/dist/index.js"'));
    assert.ok(systemd.includes('WantedBy=default.target'));

    const paths = getHelperServicePaths('/Users/tester');
    assert.ok(paths.socketPath.endsWith('kloak.sock'));
  });

  it('scopes browser extension Shadow DOM style injection by unique style IDs', () => {
    const contentTsPath = path.resolve(__dirname, '../../browser-extension/src/content.ts');
    const contentSource = fs.readFileSync(contentTsPath, 'utf-8');
    assert.strictEqual(contentSource.includes("root.querySelector('style')"), false);
    assert.ok(contentSource.includes("ensureShadowStyle(shadowRoot, 'kloak-popup-style', POPUP_STYLES, true)"));
    assert.ok(contentSource.includes("ensureShadowStyle(root, 'kloak-save-bar-style', SAVE_BAR_STYLES)"));
    assert.ok(contentSource.includes("ensureShadowStyle(root, 'kloak-session-bar-style', SESSION_BAR_STYLES)"));
  });

  it('updates popup settings, import/export, sessions, and favorites in place without full-screen resets', () => {
    const popupHtmlPath = path.resolve(__dirname, '../../browser-extension/popup/popup.html');
    const popupHtml = fs.readFileSync(popupHtmlPath, 'utf-8');
    assert.strictEqual(popupHtml.includes('.detail-pane > *'), false);
    assert.doesNotMatch(popupHtml, /\.generator-view\s*\{[^}]*animation:\s*paneSlideIn/s);
    assert.doesNotMatch(popupHtml, /\.creation-header\s*\{[^}]*animation:\s*paneSlideIn/s);

    assert.ok(popupHtml.includes('@keyframes kloakCredSwitch'));
    assert.ok(popupHtml.includes('.kloak-cred-enter'));
    assert.ok(popupHtml.includes('.kloak-tab-enter'));
    assert.ok(popupHtml.includes('.kloak-panel-swap'));
    assert.ok(popupHtml.includes('.rail-active-pill'));
    assert.ok(popupHtml.includes('id="rail-active-pill"'));

    const popupTsPath = path.resolve(__dirname, '../../browser-extension/src/popup.ts');
    const popupTs = fs.readFileSync(popupTsPath, 'utf-8');
    assert.ok(popupTs.includes('syncSettingsDom'));
    assert.ok(popupTs.includes('syncImportExportDom'));
    assert.ok(popupTs.includes('syncSessionsList'));
    assert.ok(popupTs.includes('triggerScopedAnimation'));
    assert.ok(popupTs.includes('syncRailActivePill'));
    assert.strictEqual(popupTs.includes('function renderSettings'), false);
  });

  it('uses "2FA Code" instead of "2FA OTP" and configures resizable responsive Quick Autofill panel with Liquid Glass UI and deep-link navigation', () => {
    const panelPath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/UI/AccessibilityAutofillPanel.swift');
    const panelSource = fs.readFileSync(panelPath, 'utf-8');
    assert.strictEqual(panelSource.includes('2FA OTP'), false);
    assert.ok(panelSource.includes('Text("2FA Code")'));
    assert.ok(panelSource.includes('styleMask: [.nonactivatingPanel, .borderless, .fullSizeContentView]'));
    assert.ok(panelSource.includes('PanelResizeEdgeOverlay'));
    assert.ok(panelSource.includes('applyInteractiveResize'));
    assert.ok(panelSource.includes('isInCorner'));
    assert.ok(panelSource.includes('cursorUpdate(with event: NSEvent)'));
    assert.ok(panelSource.includes('hosting.sizingOptions = []'));
    assert.ok(panelSource.includes('isInspectorOpen'));
    assert.strictEqual(panelSource.includes('verticalSplitHeightThreshold'), false);
    assert.ok(panelSource.includes('detailInspectorPane'));
    assert.ok(panelSource.includes('.id(item.id)'));
    assert.ok(panelSource.includes('maskImage'));
    assert.ok(panelSource.includes('LiquidGlassFloatingOpenButton'));
    assert.ok(panelSource.includes('SwiftUI.GlassEffectContainer'));
    assert.ok(panelSource.includes('.glassEffect('));
    assert.ok(panelSource.includes('toggleInspector'));
    assert.ok(panelSource.includes('sidebar.right'));
    assert.ok(panelSource.includes('DomainTreeService.shared.connectedTree'));
    assert.ok(panelSource.includes('SESSION EXPIRATION & AUTO-REAUTH'));
    assert.ok(panelSource.includes('QuickAutofillMoveDirection'));
    assert.ok(panelSource.includes('beginInteractiveResize'));
    assert.ok(panelSource.includes('shouldSpaceOpenKloak'));
    assert.ok(panelSource.includes('openKloakToSelectedCredential(preferLoginsTab: false)'));
    assert.ok(panelSource.includes('openKloakToSelectedCredential(preferLoginsTab: true)'));
    assert.ok(panelSource.includes('requestOpenCredential(id: targetItemId, preferLoginsTab: preferLoginsTab)'));
    assert.ok(panelSource.includes('centerAtAnchor'));

    const appPath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/KloakApp.swift');
    const appSource = fs.readFileSync(appPath, 'utf-8');
    assert.ok(appSource.includes('NSStatusBar.system.statusItem'));
    assert.ok(appSource.includes('toggleFromMenuBar'));
    assert.ok(appSource.includes('menuBarAnchorProvider'));
    assert.strictEqual(appSource.includes('MenuBarExtra'), false);

    const autofillSvcPath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/Services/AccessibilityAutofillService.swift');
    const autofillSvcSource = fs.readFileSync(autofillSvcPath, 'utf-8');
    assert.ok(autofillSvcSource.includes('toggleFromMenuBar'));
    assert.ok(autofillSvcSource.includes('isClickOnMenuBarButton'));
    assert.ok(autofillSvcSource.includes('anchorOverride'));

    const vaultStorePath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/Services/VaultStore.swift');
    const vaultStoreSource = fs.readFileSync(vaultStorePath, 'utf-8');
    assert.ok(vaultStoreSource.includes('requestOpenCredential'));

    const vaultMainPath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/Views/VaultMainView.swift');
    const vaultMainSource = fs.readFileSync(vaultMainPath, 'utf-8');
    assert.ok(vaultMainSource.includes('applyPendingDeepLinkIfNeeded'));
    assert.ok(vaultMainSource.includes('.category(.login)'));
    assert.ok(vaultMainSource.includes('if !req.preferLoginsTab'));

    const itemListPath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/Views/ItemListView.swift');
    const itemListSource = fs.readFileSync(itemListPath, 'utf-8');
    assert.ok(itemListSource.includes('proxy.scrollTo('));

    const understanderPath = path.resolve(__dirname, '../../macos-app/Sources/KloakApp/Services/SmartCredentialUnderstander.swift');
    const understanderSource = fs.readFileSync(understanderPath, 'utf-8');
    assert.strictEqual(understanderSource.includes('2FA OTP'), false);
    assert.ok(understanderSource.includes('case .authenticator: return "2FA Code"'));

    const contentTsPath = path.resolve(__dirname, '../../browser-extension/src/content.ts');
    const contentSource = fs.readFileSync(contentTsPath, 'utf-8');
    assert.strictEqual(contentSource.includes('2FA OTP'), false);
    assert.ok(contentSource.includes('2FA Code'));
  });

  it('clears extension popup card spotlight highlight on cursor exit and window blur', () => {
    const popupTsPath = path.resolve(__dirname, '../../browser-extension/src/popup.ts');
    const popupHtmlPath = path.resolve(__dirname, '../../browser-extension/popup/popup.html');
    const popupTs = fs.readFileSync(popupTsPath, 'utf-8');
    const popupHtml = fs.readFileSync(popupHtmlPath, 'utf-8');

    assert.ok(popupTs.includes('clearSpotlight'));
    assert.ok(popupTs.includes("classList.add('spotlight-active')"));
    assert.ok(popupTs.includes("classList.remove('spotlight-active')"));
    assert.ok(popupTs.includes("removeProperty('--mx')"));
    assert.ok(popupTs.includes("removeProperty('--my')"));
    assert.ok(popupTs.includes('pointerleave'));
    assert.ok(popupTs.includes('mouseleave'));
    assert.ok(popupTs.includes("window.addEventListener('blur'"));

    assert.ok(popupHtml.includes('.card.spotlight-active'));
    assert.ok(popupHtml.includes('.gen-main-card.spotlight-active'));
    assert.ok(popupHtml.includes('.io-provider-card.spotlight-active'));
    assert.ok(popupHtml.includes('.io-export-card.spotlight-active'));
    assert.ok(popupHtml.includes('.settings-card.spotlight-active'));
    assert.strictEqual(popupHtml.includes('var(--mx, 50%)'), false);
    assert.strictEqual(popupHtml.includes('var(--my, 0%)'), false);
  });
});

