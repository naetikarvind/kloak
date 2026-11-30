import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Download,
  Lock,
  Check,
  Copy,
  Fingerprint,
  ArrowUpRight,
  Cpu,
  KeyRound,
  Activity,
} from 'lucide-react';
import {
  BlurText,
  DecryptedText,
  MagnetButton,
  BorderBeam,
} from './reactbits';
import { KloakLogo } from './KloakLogo';
import { ChromeIcon } from './BrandIcons';

interface MockCredential {
  id: string;
  name: string;
  username: string;
  domain: string;
  entropy: string;
  totpSeed: number;
  tag: string;
  accent: string;
  initials: string;
}

const HERO_CREDENTIALS: MockCredential[] = [
  {
    id: 'github',
    name: 'GitHub Enterprise',
    username: 'dev@kloak.security',
    domain: 'github.com/login',
    entropy: '128 bits',
    totpSeed: 482914,
    tag: '2FA + PASSKEY',
    accent: '#7c5cff',
    initials: 'GH',
  },
  {
    id: 'google',
    name: 'Google Workspace',
    username: 'naetik@kloak.app',
    domain: 'accounts.google.com',
    entropy: '118 bits',
    totpSeed: 739204,
    tag: 'LOW RISK',
    accent: '#3b82f6',
    initials: 'GW',
  },
  {
    id: 'aws',
    name: 'AWS Root Console',
    username: 'secops@kloak.internal',
    domain: 'console.aws.amazon.com',
    entropy: '134 bits',
    totpSeed: 904512,
    tag: 'HARDWARE KEY',
    accent: '#10b981',
    initials: 'AW',
  },
];

export const Hero: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('github');
  const [previewSurface, setPreviewSurface] = useState<'macos' | 'extension'>('macos');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => 30 - (Math.floor(Date.now() / 1000) % 30));

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(30 - (Math.floor(Date.now() / 1000) % 30));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeCred = HERO_CREDENTIALS.find((c) => c.id === selectedId) || HERO_CREDENTIALS[0];
  const windowStep = Math.floor(Date.now() / 30000);
  const otpRaw = String((activeCred.totpSeed + windowStep * 7919) % 1000000).padStart(6, '0');
  const formattedOtp = `${otpRaw.slice(0, 3)} ${otpRaw.slice(3)}`;

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(label);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <section
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        padding: 'clamp(108px, 13vh, 144px) 0 clamp(68px, 8vh, 96px)',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div className="hero-grid">
          {/* Editorial Left Column */}
          <div>
            <a
              href="https://github.com/naetikarvind/kloak/releases/tag/v1.2.1"
              target="_blank"
              rel="noopener noreferrer"
              className="badge-pill"
              style={{ marginBottom: '22px', textDecoration: 'none' }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: '#10b981',
                  boxShadow: '0 0 10px #10b981',
                }}
              />
              <span>Zero-Knowledge Engine • v1.2.1</span>
              <ArrowUpRight size={13} />
            </a>

            <h1
              style={{
                fontSize: 'clamp(40px, 5.2vw, 66px)',
                fontWeight: 800,
                letterSpacing: '-0.038em',
                lineHeight: 1.03,
                color: '#ffffff',
                marginBottom: '20px',
              }}
            >
              <BlurText text="Privacy First." immediate delayStep={45} />
              <br />
              <BlurText
                text="Zero Cloud Exposure."
                immediate
                delayStep={60}
                className="text-gradient-emerald"
              />
            </h1>

            <div
              className="font-mono"
              style={{
                fontSize: '13px',
                color: '#a5b4fc',
                marginBottom: '18px',
                letterSpacing: '0.02em',
              }}
            >
              <DecryptedText
                text="AES-256-GCM • ARGON2ID • LAUNCHAGENT UDS BRIDGE"
                animateOn="mount"
                speed={22}
              />
            </div>

            <p
              style={{
                fontSize: 'clamp(16px, 1.8vw, 18.5px)',
                color: 'var(--text-muted)',
                lineHeight: 1.65,
                maxWidth: '540px',
                marginBottom: '30px',
              }}
            >
              Kloak seals every credential, passkey, and TOTP authenticator in an offline vault on your
              Mac — unlocked seamlessly via <strong style={{ color: '#e2e8f0' }}>Touch ID</strong> and bridged at{' '}
              <strong style={{ color: '#e2e8f0' }}>&lt;8ms</strong> to your browser by a background LaunchAgent daemon,
              with zero cloud servers or monthly subscriptions.
            </p>

            {/* Button-in-Button Magnet CTA Cluster */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '32px',
              }}
            >
              <MagnetButton magnetStrength={9}>
                <a
                  href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
                  className="btn-pill-cta btn-pill-primary"
                >
                  <Download size={16} />
                  <span>Download macOS (.dmg)</span>
                  <span className="cta-icon-circle">
                    <ArrowUpRight size={15} />
                  </span>
                </a>
              </MagnetButton>

              <MagnetButton magnetStrength={8}>
                <a
                  href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill-cta btn-pill-emerald"
                >
                  <ChromeIcon size={16} />
                  <span>Chrome Extension</span>
                  <span className="cta-icon-circle" style={{ background: 'rgba(16, 185, 129, 0.24)' }}>
                    <ArrowUpRight size={15} />
                  </span>
                </a>
              </MagnetButton>
            </div>

            {/* Subtle Telemetry Specs Row */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '18px',
                paddingTop: '18px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                fontSize: '12.5px',
                color: 'var(--text-muted)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={14} color="#10b981" />
                Zero Cloud Sync Required
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Cpu size={14} color="#8b6eff" />
                Standalone KloakHelper Daemon
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Fingerprint size={14} color="#38bdf8" />
                Touch ID &amp; FIDO2 Ready
              </span>
            </div>
          </div>

          {/* Interactive Double-Bezel Hero Vault & Extension Companion Showcase */}
          <div className="bezel-outer" style={{ position: 'relative' }}>
            <BorderBeam colorFrom="#7c5cff" colorTo="#22d3ee" durationSec={8} />

            <div className="bezel-inner">
              {/* Top Window Controls & Interactive Mode Switcher */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
                  background: 'rgba(255, 255, 255, 0.02)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', opacity: 0.85 }} />
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', opacity: 0.85 }} />
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', opacity: 0.85 }} />
                  <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-dim)', marginLeft: '6px' }}>
                    {previewSurface === 'macos' ? 'Kloak.app — Vault' : 'Kloak Browser Popup'}
                  </span>
                </div>

                {/* Animated Switcher */}
                <div
                  style={{
                    display: 'inline-flex',
                    padding: '3px',
                    borderRadius: '9999px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    gap: '3px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('macos')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: previewSurface === 'macos' ? '#7c5cff' : 'transparent',
                      color: previewSurface === 'macos' ? '#ffffff' : 'var(--text-muted)',
                      transition: 'all 0.22s var(--ease-spring)',
                    }}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('extension')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: previewSurface === 'extension' ? '#7c5cff' : 'transparent',
                      color: previewSurface === 'extension' ? '#ffffff' : 'var(--text-muted)',
                      transition: 'all 0.22s var(--ease-spring)',
                    }}
                  >
                    Extension
                  </button>
                </div>
              </div>

              {/* Persistent Workspace Container: never remounts switcher buttons on credential change */}
              <div
                key={previewSurface}
                className="kloak-vault-swap"
                style={{
                  display: 'grid',
                  gridTemplateColumns: previewSurface === 'macos' ? '185px 1fr' : '52px 1fr',
                  height: '372px',
                }}
              >
                {/* Sidebar OR Extension Icon Rail (stationary across credential changes) */}
                {previewSurface === 'macos' ? (
                  <div
                    style={{
                      borderRight: '1px solid rgba(255, 255, 255, 0.07)',
                      padding: '12px 10px',
                      background: 'rgba(0, 0, 0, 0.24)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div
                      className="font-mono"
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        color: 'var(--text-dim)',
                        padding: '4px 8px',
                      }}
                    >
                      CREDENTIALS ({HERO_CREDENTIALS.length})
                    </div>
                    {HERO_CREDENTIALS.map((cred) => {
                      const isActive = cred.id === activeCred.id;
                      return (
                        <button
                          key={cred.id}
                          type="button"
                          onClick={() => setSelectedId(cred.id)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '9px 10px',
                            borderRadius: '11px',
                            border: '1px solid',
                            borderColor: isActive ? 'rgba(124, 92, 255, 0.45)' : 'transparent',
                            background: isActive ? 'rgba(124, 92, 255, 0.16)' : 'transparent',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '9px',
                            transition: 'background 0.2s ease, border-color 0.2s ease',
                          }}
                        >
                          <span
                            className="font-mono"
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '7px',
                              background: `${cred.accent}24`,
                              border: `1px solid ${cred.accent}55`,
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {cred.initials}
                          </span>
                          <span style={{ overflow: 'hidden' }}>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '12px',
                                fontWeight: 650,
                                color: '#f8fafc',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {cred.name}
                            </span>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '10px',
                                color: 'var(--text-dim)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {cred.username}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                    <div
                      style={{
                        marginTop: 'auto',
                        padding: '8px 10px',
                        borderRadius: '10px',
                        background: 'rgba(16, 185, 129, 0.08)',
                        border: '1px solid rgba(16, 185, 129, 0.22)',
                        fontSize: '11px',
                        color: '#6ee7b7',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <Lock size={12} />
                      <span>KloakHelper Live</span>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      borderRight: '1px solid rgba(255, 255, 255, 0.07)',
                      padding: '12px 6px',
                      background: 'rgba(0, 0, 0, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <KloakLogo size={26} />
                    <span
                      title="Vault"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '9px',
                        background: 'rgba(124, 92, 255, 0.22)',
                        border: '1px solid rgba(124, 92, 255, 0.48)',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <KeyRound size={15} />
                    </span>
                    <span
                      title="Active Sessions"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '9px',
                        color: '#94a3b8',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Activity size={15} />
                    </span>
                  </div>
                )}

                {/* Right Pane: Persistent switcher controls (if Extension) + Jitter-Free Credential Content */}
                <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
                  {previewSurface === 'extension' && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', flexShrink: 0 }}>
                      {HERO_CREDENTIALS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          style={{
                            fontSize: '11px',
                            fontWeight: 650,
                            padding: '5px 11px',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: c.id === activeCred.id ? 'rgba(124, 92, 255, 0.65)' : 'rgba(255,255,255,0.1)',
                            background: c.id === activeCred.id ? 'rgba(124, 92, 255, 0.25)' : 'rgba(255,255,255,0.04)',
                            color: c.id === activeCred.id ? '#fff' : '#94a3b8',
                            cursor: 'pointer',
                            transition: 'background 0.18s ease, border-color 0.18s ease, color 0.18s ease',
                          }}
                        >
                          {c.initials}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Only the detail values transition cleanly with zero parent resize */}
                  <div
                    key={activeCred.id}
                    className="kloak-cred-detail-fade"
                    style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, justifyContent: 'space-between' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', minHeight: '40px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <span
                          className="font-mono"
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: `${activeCred.accent}28`,
                            border: `1px solid ${activeCred.accent}60`,
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '12px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {activeCred.initials}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '15.5px', fontWeight: 750, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {activeCred.name}
                          </div>
                          <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {activeCred.domain}
                          </div>
                        </div>
                      </div>

                      <span
                        className="font-mono"
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'rgba(16, 185, 129, 0.14)',
                          border: '1px solid rgba(16, 185, 129, 0.34)',
                          color: '#34d399',
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {activeCred.tag}
                      </span>
                    </div>

                    {/* Interactive Credential Box */}
                    <div
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '14px',
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.06em' }}>
                            USERNAME
                          </div>
                          <div style={{ fontSize: '13px', color: '#f8fafc', fontWeight: 550, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {activeCred.username}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy('user', activeCred.username)}
                          aria-label="Copy sample username"
                          style={{
                            padding: '5px 10px',
                            borderRadius: '8px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            color: copiedId === 'user' ? '#34d399' : '#cbd5e1',
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            flexShrink: 0,
                          }}
                        >
                          {copiedId === 'user' ? <Check size={12} /> : <Copy size={12} />}
                          <span>{copiedId === 'user' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)' }} />

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div>
                          <div style={{ fontSize: '10px', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.06em' }}>
                            AES-256-GCM SECRET
                          </div>
                          <div className="font-mono" style={{ fontSize: '13px', color: '#e2e8f0', letterSpacing: '0.16em' }}>
                            ••••••••••••••••
                          </div>
                        </div>
                        <span
                          className="font-mono"
                          style={{
                            fontSize: '10.5px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: 'rgba(124, 92, 255, 0.14)',
                            border: '1px solid rgba(124, 92, 255, 0.28)',
                            color: '#c4b5fd',
                            flexShrink: 0,
                          }}
                        >
                          {activeCred.entropy}
                        </span>
                      </div>
                    </div>

                    {/* Live 2FA Code Box */}
                    <div
                      style={{
                        background: 'rgba(16, 185, 129, 0.07)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        borderRadius: '14px',
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '10px', color: '#34d399', fontWeight: 700, letterSpacing: '0.08em' }}>
                          LIVE 2FA CODE
                        </div>
                        <div
                          className="font-mono"
                          style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', letterSpacing: '0.14em' }}
                        >
                          {formattedOtp}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <div
                          className="font-mono"
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            background: `conic-gradient(#10b981 ${(secondsLeft / 30) * 360}deg, rgba(255,255,255,0.08) 0deg)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <span
                            style={{
                              width: '27px',
                              height: '27px',
                              borderRadius: '50%',
                              background: '#081115',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              color: '#6ee7b7',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {secondsLeft}s
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy('totp', otpRaw)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '8px',
                            background: 'rgba(16, 185, 129, 0.2)',
                            border: '1px solid rgba(16, 185, 129, 0.42)',
                            color: '#a7f3d0',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {copiedId === 'totp' ? 'Copied!' : 'Copy 2FA'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
