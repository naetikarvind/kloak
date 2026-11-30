import React, { useRef } from 'react';
import {
  Shield,
  Terminal,
  Clock,
  Fingerprint,
  FolderSync,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { BlurText, SpotlightCard, useGsapSectionReveal } from './reactbits';

export const BentoShowcaseSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);

  return (
    <section
      id="features"
      ref={sectionRef}
      style={{
        padding: '88px 0 64px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        {/* Header */}
        <div data-reveal style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div className="badge-pill" style={{ marginBottom: '14px' }}>
            <Sparkles size={13} color="#a78bfa" />
            <span>Obsidian Architecture</span>
          </div>
          <h2
            style={{
              fontSize: 'clamp(30px, 4.2vw, 46px)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              color: '#ffffff',
              marginBottom: '14px',
            }}
          >
            <BlurText text="Engineered for Absolute Sovereignty" />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '16.5px', maxWidth: '640px', margin: '0 auto' }}>
            Every surface — desktop vault, background LaunchAgent helper, browser extension, and Raycast palette —
            shares one hardened zero-knowledge cryptographic core.
          </p>
        </div>

        {/* 12-Column Asymmetrical Magic Bento */}
        <div className="bento-grid-12">
          {/* Card 1: 7 Cols — Cryptographic Pipeline */}
          <div data-reveal className="col-span-7">
            <SpotlightCard
              spotlightColor="rgba(124, 92, 255, 0.22)"
              borderBeam
              beamColorFrom="#7c5cff"
              beamColorTo="#3b82f6"
              beamDurationSec={9}
              style={{ height: '100%', padding: '28px', position: 'relative' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '20px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '5px 12px',
                        borderRadius: '9999px',
                        background: 'rgba(124, 92, 255, 0.14)',
                        border: '1px solid rgba(124, 92, 255, 0.35)',
                        color: '#c4b5fd',
                        fontSize: '12px',
                        fontWeight: 650,
                      }}
                    >
                      <Shield size={13} />
                      Cryptographic Enclave
                    </span>
                    <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                      vault.kloak
                    </span>
                  </div>
                  <h3 style={{ fontSize: '23px', fontWeight: 750, color: '#ffffff', marginBottom: '10px', letterSpacing: '-0.02em' }}>
                    Argon2id + AES-256-GCM Local Vault
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14.5px', lineHeight: 1.65 }}>
                    Master passwords derive 256-bit keys using memory-hard Argon2id before sealing credentials, passkeys,
                    and TOTP seeds under authenticated AES-256-GCM envelopes stored inside your OS sandbox.
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: '10px',
                    paddingTop: '14px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {[
                    { k: 'KDF', v: 'Argon2id' },
                    { k: 'CIPHER', v: 'AES-256-GCM' },
                    { k: 'EXPOSURE', v: '0 Bytes Cloud' },
                  ].map((chip) => (
                    <div
                      key={chip.k}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                      }}
                    >
                      <div className="font-mono" style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
                        {chip.k}
                      </div>
                      <div className="font-mono" style={{ fontSize: '13.5px', fontWeight: 700, color: '#ffffff', marginTop: '2px' }}>
                        {chip.v}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 2: 5 Cols — Standalone KloakHelper Daemon */}
          <div data-reveal className="col-span-5">
            <SpotlightCard
              spotlightColor="rgba(34, 211, 238, 0.22)"
              style={{ height: '100%', padding: '28px' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '18px' }}>
                <div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      background: 'rgba(34, 211, 238, 0.12)',
                      border: '1px solid rgba(34, 211, 238, 0.3)',
                      color: '#67e8f9',
                      fontSize: '12px',
                      fontWeight: 650,
                      marginBottom: '14px',
                    }}
                  >
                    <Terminal size={13} />
                    Background Helper
                  </span>
                  <h3 style={{ fontSize: '21px', fontWeight: 750, color: '#ffffff', marginBottom: '8px', letterSpacing: '-0.02em' }}>
                    Always-Ready Chrome Bridge
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                    Uses a lightweight macOS LaunchAgent (<code className="font-mono" style={{ color: '#67e8f9', fontSize: '12.5px' }}>com.kloak.helper</code>) with Native Messaging &amp; UDS IPC so the
                    browser extension stays ready right after boot — even when the desktop window is closed.
                  </p>
                </div>

                <div
                  className="font-mono"
                  style={{
                    background: '#04060b',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    fontSize: '11.5px',
                    lineHeight: 1.65,
                    color: '#94a3b8',
                  }}
                >
                  <div><span style={{ color: '#22d3ee' }}>$</span> launchd -&gt; com.kloak.helper [PID active]</div>
                  <div><span style={{ color: '#10b981' }}>✓</span> socket: ~/.kloak/ipc.sock (0600)</div>
                  <div><span style={{ color: '#a78bfa' }}>⚡</span> extension auto-fill latency: 6.4ms</div>
                </div>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 3: 4 Cols — Session Watch & Expiry Detection */}
          <div data-reveal className="col-span-4">
            <SpotlightCard spotlightColor="rgba(245, 158, 11, 0.18)" style={{ height: '100%', padding: '24px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '11px',
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.34)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}
              >
                <Clock size={19} color="#fbbf24" />
              </div>
              <h3 style={{ fontSize: '18.5px', fontWeight: 750, color: '#ffffff', marginBottom: '8px' }}>
                Live Tab Session Watch
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13.8px', lineHeight: 1.6 }}>
                Tracks per-tab authenticated session health using real Chrome tab telemetry and alerts you gently if a
                session expires mid-workflow — clearing stale sessions automatically when tabs close.
              </p>
            </SpotlightCard>
          </div>

          {/* Card 4: 4 Cols — Biometric & FIDO2 */}
          <div data-reveal className="col-span-4">
            <SpotlightCard spotlightColor="rgba(16, 185, 129, 0.2)" style={{ height: '100%', padding: '24px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '11px',
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '1px solid rgba(16, 185, 129, 0.34)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}
              >
                <Fingerprint size={19} color="#34d399" />
              </div>
              <h3 style={{ fontSize: '18.5px', fontWeight: 750, color: '#ffffff', marginBottom: '8px' }}>
                Touch ID &amp; FIDO2 Enclave
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13.8px', lineHeight: 1.6 }}>
                Wrap vault unlock keys with Apple Silicon Secure Enclave biometrics or USB FIDO2 hardware keys so your
                master password never sits unprotected in swap or cloud backups.
              </p>
            </SpotlightCard>
          </div>

          {/* Card 5: 4 Cols — 1-Click Migration & Zero-Knowledge Sync */}
          <div data-reveal className="col-span-4">
            <SpotlightCard spotlightColor="rgba(59, 130, 246, 0.2)" style={{ height: '100%', padding: '24px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '11px',
                  background: 'rgba(59, 130, 246, 0.14)',
                  border: '1px solid rgba(59, 130, 246, 0.34)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}
              >
                <FolderSync size={19} color="#60a5fa" />
              </div>
              <h3 style={{ fontSize: '18.5px', fontWeight: 750, color: '#ffffff', marginBottom: '8px' }}>
                1-Click Import &amp; Encrypted Export
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '13.8px', lineHeight: 1.6 }}>
                Migrate cleanly from 1Password, Bitwarden, LastPass, Chrome, or KeePassXC, or export AES-256-GCM
                snapshots with full iCloud Drive offline portability.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontSize: '11.5px', color: '#93c5fd' }}>
                <CheckCircle2 size={13} />
                <span>Duplicate-safe credential combiner included</span>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </section>
  );
};
