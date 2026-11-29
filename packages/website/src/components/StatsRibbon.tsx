import React, { useRef } from 'react';
import { ShieldCheck, KeyRound, CloudOff, Cpu } from 'lucide-react';
import { SpotlightCard, useGsapSectionReveal } from './reactbits';

const METRICS = [
  {
    icon: ShieldCheck,
    value: 'AES-256-GCM',
    label: 'Authenticated Cipher',
    color: '#7c5cff',
    spotlight: 'rgba(124, 92, 255, 0.2)',
  },
  {
    icon: KeyRound,
    value: 'Argon2id',
    label: 'Memory-Hard Key Derivation',
    color: '#3b82f6',
    spotlight: 'rgba(59, 130, 246, 0.2)',
  },
  {
    icon: CloudOff,
    value: '0 Bytes',
    label: 'Uploaded to Cloud Servers',
    color: '#10b981',
    spotlight: 'rgba(16, 185, 129, 0.2)',
  },
  {
    icon: Cpu,
    value: '< 8ms',
    label: 'LaunchAgent UDS IPC',
    color: '#22d3ee',
    spotlight: 'rgba(34, 211, 238, 0.2)',
  },
];

export const StatsRibbon: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);

  return (
    <section
      ref={sectionRef}
      style={{
        padding: '12px 0 40px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '14px',
          }}
        >
          {METRICS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.value} data-reveal>
                <SpotlightCard spotlightColor={item.spotlight} style={{ padding: '20px 22px', height: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '12px',
                        background: `${item.color}1c`,
                        border: `1px solid ${item.color}42`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={20} color={item.color} />
                    </div>
                    <div>
                      <div
                        className="font-mono"
                        style={{
                          fontSize: '20px',
                          fontWeight: 800,
                          color: '#ffffff',
                          letterSpacing: '-0.02em',
                          lineHeight: 1.15,
                        }}
                      >
                        {item.value}
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '3px' }}>
                        {item.label}
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
