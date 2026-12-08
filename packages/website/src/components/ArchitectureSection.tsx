import React, { useRef, useState } from 'react';
import {
  Cpu,
  HardDrive,
  ShieldCheck,
  Terminal,
  Globe,
  KeyRound,
  Lock,
  ArrowRight,
  Fingerprint,
} from 'lucide-react';
import { VariableProximity, TextPressure, SpotlightCard, useGsapSectionReveal } from './reactbits';

interface ArchLayer {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  detail: string;
  specs: string[];
  color: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

const ARCH_LAYERS: ArchLayer[] = [
  {
    id: 'vault',
    badge: 'LAYER 01 — ENCLAVE STORAGE',
    title: 'Zero-Knowledge Encrypted Vault',
    subtitle: 'Argon2id Key Derivation + AES-256-GCM Cipher',
    detail:
      'Every credential, passkey, TOTP secret, payment card, and secure note is encrypted locally before hitting disk. Master keys reside in guarded volatile memory only while unlocked.',
    specs: ['AES-256-GCM AEAD', 'Argon2id Memory-Hard KDF', 'Touch ID Key Wrapping'],
    color: '#7c5cff',
    icon: HardDrive,
  },
  {
    id: 'helper',
    badge: 'LAYER 02 — LAUNCHD DAEMON',
    title: 'Standalone KloakHelper Background IPC',
    subtitle: 'Always-Active UNIX Domain Socket + Loopback Token Bridge',
    detail:
      'Installed cleanly as a lightweight LaunchAgent (com.kloak.helper), Kloak runs silently from boot so All-App Quick Autofill and the browser extension connect even when the macOS GUI window is closed.',
    specs: ['< 8ms IPC Latency', 'UNIX Socket (0600 Perms)', 'Auto-Starts at Login'],
    color: '#22d3ee',
    icon: Cpu,
  },
  {
    id: 'clients',
    badge: 'LAYER 03 — NATIVE + BROWSER',
    title: 'macOS App & Browser Extension',
    subtitle: 'Real-Time State Sync Across Desktop & Chrome',
    detail:
      'All-App Quick Autofill, password updates, and per-tab Chrome Session Watch telemetry synchronize between macOS and your browser in milliseconds over authenticated local IPC — never via remote servers.',
    specs: ['Shadow-DOM Auto-Fill Bar', 'Live Session Expiry Watch', 'Instant Vault Lock Broadcast'],
    color: '#10b981',
    icon: Globe,
  },
];

export const ArchitectureSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);
  const [selectedLayerId, setSelectedLayerId] = useState<string>('vault');

  const activeLayer = ARCH_LAYERS.find((l) => l.id === selectedLayerId) || ARCH_LAYERS[0];
  const ActiveIcon = activeLayer.icon;

  return (
    <section
      id="architecture"
      ref={sectionRef}
      style={{
        padding: '72px 0',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div data-reveal style={{ textAlign: 'center', marginBottom: '44px' }}>
          <div className="badge-pill" style={{ marginBottom: '14px' }}>
            <Lock size={13} color="#34d399" />
            <span>System Architecture</span>
          </div>
          <h2
            style={{
              fontSize: 'clamp(28px, 4vw, 44px)',
              letterSpacing: '-0.03em',
              color: '#ffffff',
              marginBottom: '12px',
            }}
          >
            <VariableProximity
              label="Three Hardened Layers. Zero Attack Surface."
              containerRef={sectionRef}
              fromWeight={600}
              toWeight={900}
              accentWords={['Hardened', 'Zero']}
              accentColor="#34d399"
            />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '16px', maxWidth: '660px', margin: '0 auto' }}>
            <TextPressure
              text="Inspect how Kloak isolates master secrets inside its background cryptographic engine while delivering instant auto-fill to macOS and Chrome."
              baseWeight={410}
              maxWeight={800}
            />
          </p>
        </div>

        <div data-reveal className="bezel-outer">
          <div className="bezel-inner" style={{ padding: 'clamp(20px, 3vw, 32px)' }}>
            {/* Top Pipeline Visual Diagram */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                marginBottom: '24px',
              }}
            >
              {ARCH_LAYERS.map((layer, index) => {
                const Icon = layer.icon;
                const isSelected = layer.id === selectedLayerId;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setSelectedLayerId(layer.id)}
                    style={{
                      textAlign: 'left',
                      padding: '16px 18px',
                      borderRadius: '16px',
                      border: '1px solid',
                      borderColor: isSelected ? `${layer.color}70` : 'rgba(255, 255, 255, 0.08)',
                      background: isSelected ? `${layer.color}18` : 'rgba(255, 255, 255, 0.025)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      transition: 'all 0.25s var(--ease-spring)',
                      boxShadow: isSelected ? `0 8px 26px -10px ${layer.color}55` : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="font-mono" style={{ fontSize: '10px', fontWeight: 700, color: layer.color }}>
                        0{index + 1}
                      </span>
                      <ArrowRight
                        size={14}
                        color={isSelected ? layer.color : '#64748b'}
                        style={{
                          transform: isSelected ? 'translateX(2px)' : 'none',
                          transition: 'transform 0.2s ease',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '9px',
                          background: `${layer.color}20`,
                          border: `1px solid ${layer.color}44`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={17} color={layer.color} />
                      </div>
                      <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '14.5px', lineHeight: 1.25 }}>
                        {layer.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Layer Inspector */}
            <SpotlightCard
              key={activeLayer.id}
              spotlightColor={`${activeLayer.color}26`}
              borderBeam
              beamColorFrom={activeLayer.color}
              beamColorTo="#3b82f6"
              beamDurationSec={8}
              className="kloak-cred-detail-fade"
              style={{
                padding: 'clamp(22px, 3vw, 30px)',
                borderRadius: '18px',
                minHeight: '220px',
                position: 'relative',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '24px',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div
                    className="font-mono"
                    style={{ fontSize: '11px', fontWeight: 700, color: activeLayer.color, letterSpacing: '0.06em', marginBottom: '8px' }}
                  >
                    {activeLayer.badge}
                  </div>
                  <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#ffffff', marginBottom: '6px' }}>
                    {activeLayer.subtitle}
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14.5px', lineHeight: 1.65 }}>
                    {activeLayer.detail}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {activeLayer.specs.map((spec) => (
                    <div
                      key={spec}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '11px 14px',
                        borderRadius: '12px',
                        background: 'rgba(255, 255, 255, 0.035)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 650, color: '#e2e8f0' }}>
                        <ActiveIcon size={15} color={activeLayer.color} />
                        {spec}
                      </span>
                      <ShieldCheck size={15} color="#10b981" />
                    </div>
                  ))}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      marginTop: '4px',
                      fontSize: '12px',
                      color: 'var(--text-dim)',
                    }}
                  >
                    <Fingerprint size={14} color="#a78bfa" />
                    <span>Zero cloud relays</span>
                    <span>•</span>
                    <KeyRound size={14} color="#34d399" />
                    <span>Instant lock across all tabs</span>
                    <span>•</span>
                    <Terminal size={14} color="#22d3ee" />
                    <span>Native IPC</span>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </section>
  );
};
