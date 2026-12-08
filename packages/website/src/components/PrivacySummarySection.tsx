import React, { useRef } from 'react';
import { ShieldCheck, ArrowUpRight, LockKeyhole, EyeOff, FileCheck2 } from 'lucide-react';
import { VariableProximity, TextPressure, SpotlightCard, SpecularButton, useGsapSectionReveal } from './reactbits';

export const PrivacySummarySection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);

  return (
    <section
      id="privacy"
      ref={sectionRef}
      style={{
        padding: '64px 0',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div data-reveal className="bezel-outer">
          <SpotlightCard
            spotlightColor="rgba(16, 185, 129, 0.16)"
            className="bezel-inner"
            style={{ padding: 'clamp(28px, 4vw, 44px)', borderRadius: '22px' }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '32px',
                alignItems: 'center',
              }}
            >
              <div>
                <div className="badge-pill" style={{ marginBottom: '16px', background: 'rgba(16, 185, 129, 0.12)', borderColor: 'rgba(16, 185, 129, 0.34)', color: '#a7f3d0' }}>
                  <ShieldCheck size={14} color="#10b981" />
                  <span>Zero-Telemetry Guarantee</span>
                </div>
                <h2
                  style={{
                    fontSize: 'clamp(26px, 3.6vw, 40px)',
                    letterSpacing: '-0.03em',
                    lineHeight: 1.12,
                    color: '#ffffff',
                    marginBottom: '14px',
                  }}
                >
                  <VariableProximity
                    label="Nothing Leaves Your Mac. Literally."
                    containerRef={sectionRef}
                    fromWeight={600}
                    toWeight={900}
                    accentWords={['Literally.']}
                    accentColor="#34d399"
                  />
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', lineHeight: 1.65, marginBottom: '24px' }}>
                  <TextPressure
                    text="Kloak operates without analytics SDKs, remote telemetry endpoints, or cloud accounts. All IPC runs strictly over authenticated UNIX domain sockets on your Mac."
                    baseWeight={410}
                    maxWeight={800}
                  />
                </p>

                <SpecularButton href="privacy.html" variant="emerald" size="md">
                  <FileCheck2 size={16} />
                  <span>Read Full Privacy Architecture</span>
                  <ArrowUpRight size={15} data-spec-icon />
                </SpecularButton>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  {
                    icon: EyeOff,
                    title: 'No Analytics or Remote Calls',
                    desc: 'Extension permissions and macOS host contain zero third-party trackers.',
                  },
                  {
                    icon: LockKeyhole,
                    title: 'User-Controlled Keys & Enclave',
                    desc: 'Touch ID wraps vault access purely inside your Apple Silicon Secure Enclave.',
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.title}
                      style={{
                        padding: '16px 18px',
                        borderRadius: '14px',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '14px',
                      }}
                    >
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          background: 'rgba(16, 185, 129, 0.14)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={17} color="#34d399" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '14.5px', marginBottom: '3px' }}>
                          {row.title}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.55 }}>
                          {row.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
};
