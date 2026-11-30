import React, { useRef, useState } from 'react';
import {
  Download,
  ArrowUpRight,
  Monitor,
  Terminal,
  PackageCheck,
  Sparkles,
  Check,
  Copy,
} from 'lucide-react';
import { ChromeIcon } from './BrandIcons';
import { BlurText, MagnetButton, SpotlightCard, useGsapSectionReveal } from './reactbits';

export const DownloadsSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);
  const [setupTab, setSetupTab] = useState<'dmg' | 'extension' | 'raycast'>('dmg');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const installSnippets: Record<'dmg' | 'extension' | 'raycast', { title: string; steps: string[]; cmd?: string }> = {
    dmg: {
      title: 'macOS Universal DMG + Background LaunchAgent',
      steps: [
        'Download Kloak-macOS.dmg and drag Kloak into /Applications.',
        'Open Kloak once to enroll Touch ID and install the background com.kloak.helper LaunchAgent.',
        'Enable the Chrome extension — your vault stays reachable even when the desktop window is closed.',
      ],
      cmd: 'launchctl list | grep kloak',
    },
    extension: {
      title: 'Chrome, Brave, Arc & Edge Companion',
      steps: [
        'Install Kloak directly from the Chrome Web Store or download the v1.2.1 extension zip.',
        'Click the toolbar icon to auto-discover your running KloakHelper LaunchAgent via Native Messaging.',
        'Press Cmd+Shift+L anywhere or click inline Kloak badges for 1-click auto-fill and session protection.',
      ],
    },
    raycast: {
      title: 'Raycast Command Palette Extension',
      steps: [
        'Clone or open packages/raycast-extension from the GitHub repository.',
        'Run npm install && npm run dev to link Kloak commands straight into Raycast.',
        'Fuzzy-search credentials, copy TOTP 2FA codes, or generate high-entropy secrets in milliseconds.',
      ],
      cmd: 'cd packages/raycast-extension && npm install && npm run dev',
    },
  };

  const activeSnippet = installSnippets[setupTab];

  const handleCopyCmd = () => {
    if (!activeSnippet.cmd) return;
    navigator.clipboard?.writeText(activeSnippet.cmd).catch(() => {});
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1600);
  };

  return (
    <section
      id="downloads"
      ref={sectionRef}
      style={{
        padding: '80px 0 64px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div data-reveal style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div className="badge-pill" style={{ marginBottom: '14px' }}>
            <Sparkles size={13} color="#34d399" />
            <span>Release v1.2.1</span>
          </div>
          <h2
            style={{
              fontSize: 'clamp(30px, 4.2vw, 46px)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: '#ffffff',
              marginBottom: '12px',
            }}
          >
            <BlurText text="Install Kloak Across Every Surface" />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '16px', maxWidth: '640px', margin: '0 auto' }}>
            Native macOS Universal App, standalone Chromium Extension, and Raycast Command Palette — completely free and open source.
          </p>
        </div>

        {/* 3 Target Cards */}
        <div
          data-reveal
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '18px',
            marginBottom: '26px',
          }}
        >
          {/* Card 1: macOS App */}
          <SpotlightCard
            spotlightColor="rgba(124, 92, 255, 0.24)"
            borderBeam
            beamColorFrom="#7c5cff"
            beamColorTo="#3b82f6"
            beamDurationSec={7}
            style={{ padding: '26px', position: 'relative' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(124, 92, 255, 0.16)',
                      border: '1px solid rgba(124, 92, 255, 0.36)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Monitor size={21} color="#c4b5fd" />
                  </div>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '4px 9px',
                      borderRadius: '9999px',
                      background: 'rgba(124, 92, 255, 0.18)',
                      color: '#c4b5fd',
                    }}
                  >
                    RECOMMENDED
                  </span>
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: 750, color: '#ffffff', marginBottom: '6px' }}>
                  macOS Desktop &amp; Helper
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13.8px', lineHeight: 1.6 }}>
                  Apple Silicon + Intel Universal{' '}
                  <code className="font-mono" style={{ color: '#cbd5e1', fontSize: '12.5px' }}>.dmg</code>{' '}
                  with Secure Enclave Touch ID and background{' '}
                  <code className="font-mono" style={{ color: '#cbd5e1', fontSize: '12.5px' }}>KloakHelper</code>{' '}
                  LaunchAgent.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <MagnetButton magnetStrength={7}>
                  <a
                    href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
                    className="btn-pill-cta btn-pill-primary"
                    style={{ width: '100%', justifyContent: 'space-between' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Download size={15} />
                      Download macOS (.dmg)
                    </span>
                    <span className="cta-icon-circle">
                      <ArrowUpRight size={14} />
                    </span>
                  </a>
                </MagnetButton>
                <a
                  href="https://github.com/naetikarvind/kloak/releases/tag/v1.2.1"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '12px', color: 'var(--text-dim)', textDecoration: 'none', textAlign: 'center' }}
                >
                  View v1.2.1 Release Checksums &amp; Notes →
                </a>
              </div>
            </div>
          </SpotlightCard>

          {/* Card 2: Browser Extension */}
          <SpotlightCard spotlightColor="rgba(16, 185, 129, 0.22)" style={{ padding: '26px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(16, 185, 129, 0.16)',
                      border: '1px solid rgba(16, 185, 129, 0.36)',
                      color: '#34d399',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ChromeIcon size={21} />
                  </div>
                  <span className="font-mono" style={{ fontSize: '11px', color: '#6ee7b7' }}>
                    MANIFEST V3
                  </span>
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: 750, color: '#ffffff', marginBottom: '6px' }}>
                  Browser Extension v1.2.1
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13.8px', lineHeight: 1.6 }}>
                  Shadow-DOM auto-fill chips, real-time tab session expiry guard, universal importer, and standalone background daemon sync.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <MagnetButton magnetStrength={7}>
                  <a
                    href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill-cta btn-pill-emerald"
                    style={{ width: '100%', justifyContent: 'space-between' }}
                  >
                    <span>Chrome Web Store</span>
                    <span className="cta-icon-circle" style={{ background: 'rgba(16, 185, 129, 0.24)' }}>
                      <ArrowUpRight size={14} />
                    </span>
                  </a>
                </MagnetButton>
                <a
                  href="https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.2.1.zip"
                  style={{ fontSize: '12px', color: 'var(--text-dim)', textDecoration: 'none', textAlign: 'center' }}
                >
                  Or download manual v1.2.1 .zip →
                </a>
              </div>
            </div>
          </SpotlightCard>

          {/* Card 3: Raycast Extension */}
          <SpotlightCard spotlightColor="rgba(59, 130, 246, 0.22)" style={{ padding: '26px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(59, 130, 246, 0.16)',
                      border: '1px solid rgba(59, 130, 246, 0.36)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Terminal size={21} color="#60a5fa" />
                  </div>
                  <span className="font-mono" style={{ fontSize: '11px', color: '#93c5fd' }}>
                    DEVELOPERS
                  </span>
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: 750, color: '#ffffff', marginBottom: '6px' }}>
                  Raycast Integration
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13.8px', lineHeight: 1.6 }}>
                  Instant fuzzy search across vault secrets, live 2FA codes, and key generation straight from your Mac command palette.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <MagnetButton magnetStrength={7}>
                  <a
                    href="https://github.com/naetikarvind/kloak/tree/main/packages/raycast-extension"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill-cta btn-pill-secondary"
                    style={{ width: '100%', justifyContent: 'space-between', padding: '6px 8px 6px 18px' }}
                  >
                    <span>Explore Raycast Package</span>
                    <span className="cta-icon-circle">
                      <ArrowUpRight size={14} />
                    </span>
                  </a>
                </MagnetButton>
                <span style={{ fontSize: '12px', color: 'var(--text-dim)', textAlign: 'center' }}>
                  Shared UDS IPC with desktop helper
                </span>
              </div>
            </div>
          </SpotlightCard>
        </div>

        {/* Interactive Quick-Start Drawer */}
        <div data-reveal className="bezel-outer">
          <div className="bezel-inner" style={{ padding: '22px 24px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '18px',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '14.5px', color: '#ffffff' }}>
                <PackageCheck size={16} color="#10b981" />
                <span>Setup Checklist</span>
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  gap: '4px',
                  padding: '4px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                {([
                  { id: 'dmg', label: 'macOS App' },
                  { id: 'extension', label: 'Extension' },
                  { id: 'raycast', label: 'Raycast' },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSetupTab(tab.id)}
                    style={{
                      padding: '6px 13px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 650,
                      background: setupTab === tab.id ? 'rgba(124, 92, 255, 0.25)' : 'transparent',
                      color: setupTab === tab.id ? '#ffffff' : 'var(--text-muted)',
                      transition: 'all 0.2s var(--ease-spring)',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div key={setupTab} className="kloak-vault-swap">
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#e2e8f0', marginBottom: '12px' }}>
                {activeSnippet.title}
              </div>
              <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: activeSnippet.cmd ? '14px' : '0' }}>
                {activeSnippet.steps.map((step, i) => (
                  <li key={step} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13.5px', color: 'var(--text-muted)' }}>
                    <span
                      className="font-mono"
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '6px',
                        background: 'rgba(124, 92, 255, 0.16)',
                        color: '#c4b5fd',
                        fontSize: '11px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              {activeSnippet.cmd && (
                <div
                  className="font-mono"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: '#04060c',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    fontSize: '12.5px',
                    color: '#67e8f9',
                  }}
                >
                  <span>$ {activeSnippet.cmd}</span>
                  <button
                    type="button"
                    onClick={handleCopyCmd}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '7px',
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: copiedCmd ? '#34d399' : '#cbd5e1',
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    {copiedCmd ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
