import React, { useRef, useState } from 'react';
import {
  Keyboard,
  ShieldAlert,
  ShieldCheck,
  Laptop,
  Fingerprint,
  Clock,
  Cpu,
  FolderLock,
  ArrowUpRight,
  Download,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import {
  VariableProximity,
  TextPressure,
  SpecularButton,
  SpotlightCard,
  useGsapSectionReveal,
} from './reactbits';

export const MacOSShowcaseSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);

  const [quickfillPoint, setQuickfillPoint] = useState(0);
  const [sessionTab, setSessionTab] = useState<'sessions' | 'vault'>('sessions');
  const [healthFilter, setHealthFilter] = useState(0);

  const quickfillHighlights = [
    {
      title: 'Arrow-Key Grid & Smart Matching',
      desc: 'Detects your frontmost app — like "MATCHED FOR ARC" — and lets you glide across accounts with ← ↑ ↓ → arrow keys.',
      kbd: '← ↑ ↓ →',
    },
    {
      title: 'Passwords, Live 2FA & Recovery Codes',
      desc: 'Every account card surfaces masked secrets, live 30s TOTP countdowns, and one-keystroke REC recovery codes.',
      kbd: '↵ Fill',
    },
    {
      title: 'Split Detail Panel & Deep Inspection',
      desc: 'Expand the right-hand ecosystem inspector for username, live OTP ring, and Session Expiration health, or press Space to open in All Items.',
      kbd: 'Space',
    },
  ];

  const healthHighlights = [
    {
      badge: 'REUSED (1)',
      title: 'Detect Duplicate Secrets Locally',
      desc: 'Flags shared passwords across services like Stripe Dashboard and Vercel Preview Portal without hashing or uploading anything to remote APIs.',
    },
    {
      badge: 'WEAK (1)',
      title: 'Instant Entropy Strengthening',
      desc: 'Surfaces short or predictable secrets (like 6-character sandbox logins) with a 1-click Strengthen Password action.',
    },
    {
      badge: 'NO 2FA (3)',
      title: 'Merge Duplicates & Enable TOTP',
      desc: 'Consolidate duplicate entries with Merge and track every account missing two-factor protection directly from your audit list.',
    },
  ];

  return (
    <section
      id="macos-app"
      ref={sectionRef}
      className="droppy-section"
      style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        background:
          'linear-gradient(180deg, rgba(10, 14, 26, 0.55) 0%, rgba(5, 7, 13, 0.2) 55%, rgba(10, 14, 26, 0.45) 100%)',
      }}
    >
      <div className="container">
        {/* Product 1 Editorial Header */}
        <div data-reveal style={{ textAlign: 'center', maxWidth: '820px', margin: '0 auto 76px' }}>
          <div className="badge-pill" style={{ marginBottom: '16px' }}>
            <Laptop size={13} color="#a78bfa" />
            <span>Product 01 · Kloak for macOS</span>
          </div>

          <h2
            style={{
              fontSize: 'clamp(34px, 5vw, 58px)',
              lineHeight: 1.06,
              letterSpacing: '-0.035em',
              color: '#ffffff',
              marginBottom: '16px',
            }}
          >
            <VariableProximity
              label="Native macOS Craft. Liquid Glass Speed."
              containerRef={sectionRef}
              fromWeight={600}
              toWeight={900}
              fromOpsz={32}
              toOpsz={104}
              accentWords={['Craft.', 'Speed.']}
              accentColor="#a78bfa"
            />
          </h2>

          <p
            style={{
              fontSize: 'clamp(16px, 1.9vw, 19px)',
              color: 'var(--text-muted)',
              lineHeight: 1.65,
              marginBottom: '26px',
            }}
          >
            <TextPressure
              text="Built natively in SwiftUI for Apple Silicon & Intel — uniting an All-App Quick Autofill Popup, real-time Session Watch, and local security auditing."
              baseWeight={410}
              maxWeight={800}
            />
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <SpecularButton
              href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
              variant="primary"
              size="md"
            >
              <Download size={15} />
              <span>Download Kloak-macOS.dmg</span>
              <ArrowUpRight size={15} data-spec-icon />
            </SpecularButton>
          </div>
        </div>

        {/* CHAPTER 1: All-App Quick Autofill Popup */}
        <div data-reveal className="droppy-chapter-grid" style={{ marginBottom: '96px' }}>
          <div className="droppy-copy-col">
            <div className="badge-pill" style={{ marginBottom: '14px' }}>
              <Keyboard size={13} color="#22d3ee" />
              <span>All-App Quick Autofill Popup</span>
            </div>

            <h3
              style={{
                fontSize: 'clamp(26px, 3.3vw, 38px)',
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                color: '#ffffff',
                marginBottom: '12px',
              }}
            >
              <VariableProximity
                label="Fill Anywhere on macOS Without Switching Windows."
                containerRef={sectionRef}
                fromWeight={600}
                toWeight={880}
                accentWords={['Anywhere']}
                accentColor="#67e8f9"
              />
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', lineHeight: 1.65, marginBottom: '22px' }}>
              <TextPressure
                text="Summon the floating Liquid Glass popup near your active app — navigate logins, 2FA rings, and recovery codes purely by keyboard."
                baseWeight={400}
                maxWeight={780}
              />
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {quickfillHighlights.map((item, idx) => {
                const active = idx === quickfillPoint;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setQuickfillPoint(idx)}
                    className={`droppy-feature-pill ${active ? 'is-active' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        marginBottom: '4px',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: '14.5px', color: '#ffffff' }}>
                        {item.title}
                      </span>
                      <span className="kloak-kbd">{item.kbd}</span>
                    </div>
                    <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5 }}>
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="droppy-media-stage">
            <div className="droppy-media-viewport">
              <img
                src="./screenshots/macos-quick-autofill.png"
                alt="Kloak macOS All-App Quick Autofill Popup showing matched accounts, 2FA countdown ring, and split detail inspector"
                className="droppy-media-img"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* CHAPTER 2: Session Watch + Liquid Glass Vault */}
        <div data-reveal className="droppy-chapter-grid is-reversed" style={{ marginBottom: '96px' }}>
          <div className="droppy-media-stage">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '6px 10px 10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'inline-flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setSessionTab('sessions')}
                  className={`specular-btn specular-btn-sm ${
                    sessionTab === 'sessions' ? 'specular-btn-primary' : 'specular-btn-dark'
                  }`}
                >
                  <ShieldAlert size={13} />
                  <span>Session Watch</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSessionTab('vault')}
                  className={`specular-btn specular-btn-sm ${
                    sessionTab === 'vault' ? 'specular-btn-primary' : 'specular-btn-dark'
                  }`}
                >
                  <Clock size={13} />
                  <span>Vault &amp; 2FA Rings</span>
                </button>
              </div>
              <span className="font-mono" style={{ fontSize: '11px', color: '#94a3b8' }}>
                {sessionTab === 'sessions'
                  ? 'Active Browser Session Telemetry'
                  : '3-Column Vault + Live TOTP'}
              </span>
            </div>

            <div className="droppy-media-viewport">
              <img
                key={sessionTab}
                src={
                  sessionTab === 'sessions'
                    ? './screenshots/macos-session-watch.png'
                    : './screenshots/macos-vault-main.png'
                }
                alt={
                  sessionTab === 'sessions'
                    ? 'Kloak macOS Session Expiration & Auto-Reauth Monitor'
                    : 'Kloak macOS 3-column Liquid Glass Vault with live 2FA codes'
                }
                className="droppy-media-img kloak-vault-swap"
                loading="lazy"
              />
            </div>
          </div>

          <div className="droppy-copy-col">
            <div
              className="badge-pill"
              style={{
                marginBottom: '14px',
                background: 'rgba(245, 158, 11, 0.12)',
                borderColor: 'rgba(245, 158, 11, 0.34)',
                color: '#fde68a',
              }}
            >
              <RefreshCw size={13} color="#fbbf24" />
              <span>Session Watch &amp; Liquid Glass Vault</span>
            </div>

            <h3
              style={{
                fontSize: 'clamp(26px, 3.3vw, 38px)',
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                color: '#ffffff',
                marginBottom: '12px',
              }}
            >
              <VariableProximity
                label="Never Lose Unsaved Work to a Session Timeout."
                containerRef={sectionRef}
                fromWeight={600}
                toWeight={880}
                accentWords={['Timeout.', 'Session']}
                accentColor="#fbbf24"
              />
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', lineHeight: 1.65, marginBottom: '22px' }}>
              <TextPressure
                text="Monitor live authenticated sessions for Linear, AWS Console, and GitHub right from macOS — with configurable Auto OAuth Refresh and draft warnings."
                baseWeight={400}
                maxWeight={780}
              />
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '14px',
                  background: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.24)',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={18} color="#fbbf24" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#ffffff', marginBottom: '3px' }}>
                    Draft Preservation Warnings
                  </div>
                  <div style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5 }}>
                    Detects unsaved state (such as Linear issue editors or expired AWS IAM tabs) and alerts before cookies drop.
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '14px',
                  background: 'rgba(124, 92, 255, 0.08)',
                  border: '1px solid rgba(124, 92, 255, 0.24)',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start',
                }}
              >
                <RefreshCw size={18} color="#a78bfa" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#ffffff', marginBottom: '3px' }}>
                    Per-Domain Security Policies
                  </div>
                  <div style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.5 }}>
                    Toggle between Auto OAuth Refresh, Notify Only, or 1-Click Re-Auth individually per service inside your vault.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CHAPTER 3: Password Health & Local Security Audit */}
        <div data-reveal className="droppy-chapter-grid" style={{ marginBottom: '78px' }}>
          <div className="droppy-copy-col">
            <div
              className="badge-pill"
              style={{
                marginBottom: '14px',
                background: 'rgba(239, 68, 68, 0.12)',
                borderColor: 'rgba(239, 68, 68, 0.34)',
                color: '#fecaca',
              }}
            >
              <ShieldCheck size={13} color="#f87171" />
              <span>Password Health Audit</span>
            </div>

            <h3
              style={{
                fontSize: 'clamp(26px, 3.3vw, 38px)',
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                color: '#ffffff',
                marginBottom: '12px',
              }}
            >
              <VariableProximity
                label="Audit Weak, Reused & Unprotected Logins Offline."
                containerRef={sectionRef}
                fromWeight={600}
                toWeight={880}
                accentWords={['Reused', 'Offline.']}
                accentColor="#f87171"
              />
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', lineHeight: 1.65, marginBottom: '22px' }}>
              <TextPressure
                text="Pinpoint duplicate passwords across services, short secrets, and accounts missing 2FA — then merge or strengthen them in one click."
                baseWeight={400}
                maxWeight={780}
              />
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {healthHighlights.map((item, idx) => {
                const active = idx === healthFilter;
                return (
                  <button
                    key={item.badge}
                    type="button"
                    onClick={() => setHealthFilter(idx)}
                    className={`droppy-feature-pill ${active ? 'is-active' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: '6px',
                          background: 'rgba(239, 68, 68, 0.16)',
                          color: '#fca5a5',
                        }}
                      >
                        {item.badge}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '14.5px', color: '#ffffff' }}>
                        {item.title}
                      </span>
                    </div>
                    <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5 }}>
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="droppy-media-stage">
            <div className="droppy-media-viewport">
              <img
                src="./screenshots/macos-password-health.png"
                alt="Kloak macOS Password Health dashboard displaying Reused, Weak, and Missing 2FA audits with Merge and Generate New Password controls"
                className="droppy-media-img"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* "And more on macOS" 4-Tile Strip (Droppy aesthetic) */}
        <div data-reveal>
          <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <h4 style={{ fontSize: '22px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
              <VariableProximity
                label="And even more built into macOS."
                containerRef={sectionRef}
                fromWeight={640}
                toWeight={900}
                accentWords={['macOS.']}
                accentColor="#a78bfa"
              />
            </h4>
            <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              Apple Silicon Universal · Zero Subscriptions
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '14px',
            }}
          >
            {[
              {
                icon: Fingerprint,
                title: 'Touch ID Secure Enclave',
                desc: 'Keys unwrap inside hardware silicon — unlock your vault or quick-fill with your fingertip.',
                color: '#a78bfa',
              },
              {
                icon: Cpu,
                title: 'Standalone KloakHelper',
                desc: 'Background LaunchAgent serves local extension IPC even when the desktop window is closed.',
                color: '#22d3ee',
              },
              {
                icon: Clock,
                title: 'Live 2FA Countdown Rings',
                desc: 'SHA-1/SHA-256 TOTP generator built right into vault lists and All-App Quick Autofill.',
                color: '#34d399',
              },
              {
                icon: FolderLock,
                title: 'iCloud Drive File Sync',
                desc: 'Optionally point your local encrypted envelope at iCloud Drive for zero-server sync.',
                color: '#60a5fa',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <SpotlightCard
                  key={card.title}
                  spotlightColor="rgba(124, 92, 255, 0.16)"
                  style={{ padding: '20px' }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '12px',
                    }}
                  >
                    <Icon size={17} color={card.color} />
                  </div>
                  <div style={{ fontWeight: 750, fontSize: '15px', color: '#ffffff', marginBottom: '6px' }}>
                    {card.title}
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                    {card.desc}
                  </p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
