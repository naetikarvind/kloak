import React, { useRef, useState } from 'react';
import {
  Download,
  ArrowUpRight,
  Monitor,
  PackageCheck,
  Sparkles,
  Check,
  Copy,
} from 'lucide-react';
import { ChromeIcon } from './BrandIcons';
import {
  VariableProximity,
  TextPressure,
  SpecularButton,
  SpotlightCard,
  useGsapSectionReveal,
} from './reactbits';

export const DownloadsSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);
  const [setupTab, setSetupTab] = useState<'dmg' | 'extension'>('dmg');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const installSnippets: Record<'dmg' | 'extension', { title: string; steps: string[]; cmd?: string }> = {
    dmg: {
      title: 'macOS Universal DMG + Background LaunchAgent',
      steps: [
        'Download Kloak-macOS.dmg and drag Kloak into /Applications.',
        'Open Kloak once to enroll Touch ID and install the background com.kloak.helper LaunchAgent.',
        'Summon All-App Quick Autofill across any desktop app or launch the browser extension seamlessly.',
      ],
      cmd: 'launchctl list | grep kloak',
    },
    extension: {
      title: 'Chrome, Brave, Arc, Edge & Opera Companion',
      steps: [
        'Install Kloak directly from the Chrome Web Store or download the v1.2.1 extension zip.',
        'Click the toolbar icon to auto-discover your running KloakHelper LaunchAgent via Native Messaging.',
        'Press Cmd+Shift+L anywhere or click inline Kloak badges for 1-click auto-fill, 2FA rings, and Session Watch.',
      ],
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
        padding: '84px 0 64px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div data-reveal style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div className="badge-pill" style={{ marginBottom: '14px' }}>
            <Sparkles size={13} color="#34d399" />
            <span>Release v1.2.1 · Dual Package</span>
          </div>
          <h2
            style={{
              fontSize: 'clamp(30px, 4.2vw, 48px)',
              letterSpacing: '-0.03em',
              color: '#ffffff',
              marginBottom: '12px',
            }}
          >
            <VariableProximity
              label="Download Kloak for macOS & Browser"
              containerRef={sectionRef}
              fromWeight={600}
              toWeight={900}
              accentWords={['macOS', 'Browser']}
              accentColor="#a78bfa"
            />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '16px', maxWidth: '640px', margin: '0 auto' }}>
            <TextPressure
              text="Pair the native macOS Universal Desktop App with our Manifest V3 Browser Extension — 100% free and open source."
              baseWeight={410}
              maxWeight={800}
            />
          </p>
        </div>

        {/* Two Dedicated Product Download Cards */}
        <div
          data-reveal
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '20px',
            marginBottom: '26px',
            maxWidth: '940px',
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          {/* Card 1: macOS App */}
          <SpotlightCard
            spotlightColor="rgba(124, 92, 255, 0.24)"
            borderBeam
            beamColorFrom="#7c5cff"
            beamColorTo="#3b82f6"
            beamDurationSec={7}
            style={{ padding: '28px', position: 'relative' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '22px' }}>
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
                    MACOS UNIVERSAL
                  </span>
                </div>
                <h3 style={{ fontSize: '21px', fontWeight: 750, color: '#ffffff', marginBottom: '8px' }}>
                  macOS Desktop App &amp; Helper
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                  Apple Silicon + Intel{' '}
                  <code className="font-mono" style={{ color: '#cbd5e1', fontSize: '12.5px' }}>.dmg</code>{' '}
                  with All-App Quick Autofill Popup, Session Watch, Password Health, Touch ID, and{' '}
                  <code className="font-mono" style={{ color: '#cbd5e1', fontSize: '12.5px' }}>KloakHelper</code>.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <SpecularButton
                  href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
                  variant="primary"
                  size="lg"
                  style={{ width: '100%', justifyContent: 'space-between' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Download size={16} />
                    Download macOS (.dmg)
                  </span>
                  <ArrowUpRight size={16} data-spec-icon />
                </SpecularButton>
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
          <SpotlightCard spotlightColor="rgba(16, 185, 129, 0.22)" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '22px' }}>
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
                <h3 style={{ fontSize: '21px', fontWeight: 750, color: '#ffffff', marginBottom: '8px' }}>
                  Browser Extension v1.2.1
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                  Shadow-DOM inline autofill bar, live 2FA countdown rings, per-tab Session Watch alerts, and Side Panel for Chrome, Brave, Arc &amp; Edge.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <SpecularButton
                  href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="emerald"
                  size="lg"
                  style={{ width: '100%', justifyContent: 'space-between' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <ChromeIcon size={16} />
                    Add from Chrome Web Store
                  </span>
                  <ArrowUpRight size={16} data-spec-icon />
                </SpecularButton>
                <a
                  href="https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.2.1.zip"
                  style={{ fontSize: '12px', color: 'var(--text-dim)', textDecoration: 'none', textAlign: 'center' }}
                >
                  Or download manual v1.2.1 .zip →
                </a>
              </div>
            </div>
          </SpotlightCard>
        </div>

        {/* Interactive Quick-Start Drawer */}
        <div data-reveal className="bezel-outer" style={{ maxWidth: '940px', margin: '0 auto' }}>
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
                  { id: 'extension', label: 'Browser Extension' },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSetupTab(tab.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 650,
                      background: setupTab === tab.id ? 'rgba(124, 92, 255, 0.28)' : 'transparent',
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
