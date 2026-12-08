import React, { useRef, useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';
import { VariableProximity, TextPressure, useGsapSectionReveal } from './reactbits';

interface FaqItem {
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    q: 'Does the browser extension require the macOS desktop app window to stay open?',
    a: 'No. Kloak includes a lightweight standalone background LaunchAgent (com.kloak.helper) that initializes at login and maintains encrypted Native Messaging + UDS IPC so browser auto-fill, generator, and session protection work seamlessly even if the macOS window is closed.',
  },
  {
    q: 'Where are my credentials stored and how are they encrypted?',
    a: 'Every secret — logins, passkeys, TOTP seeds, notes, cards, and aliases — is stored strictly locally on your Mac inside encrypted AES-256-GCM envelopes using keys derived with Argon2id. Nothing is transmitted to any Kloak server.',
  },
  {
    q: 'Can I import my existing passwords from 1Password, Bitwarden, or Chrome?',
    a: 'Yes. Both the macOS app and the Browser Extension feature a 1-Click Universal Importer supporting 1Password (.1pux / CSV), Bitwarden JSON/CSV, LastPass, KeePassXC XML, and Chrome/Brave CSV exports with smart deduplication.',
  },
  {
    q: 'How does Kloak detect expired sessions vs active logins?',
    a: 'Kloak tracks real tab lifecycle state and page auth transitions inside Chrome, clearing expired state immediately when tabs close and notifying you cleanly only when an authenticated session ends rather than interrupting active sign-in flows.',
  },
  {
    q: 'How can I sync my vault between two Macs without cloud servers?',
    a: 'Point your Kloak encrypted vault location to your iCloud Drive folder or create an AES-256-GCM snapshot export whenever needed. Keys stay strictly inside your hardware Touch ID / master password — never decrypted remotely.',
  },
  {
    q: 'Is Kloak completely free and open source?',
    a: 'Yes. Kloak has zero paid tiers, zero seat licenses, and zero feature paywalls — including All-App Quick Autofill, built-in TOTP 2FA rings, Password Health audits, and per-tab Session Watch.',
  },
];

export const FaqSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      ref={sectionRef}
      style={{
        padding: '72px 0 96px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container" style={{ maxWidth: '860px' }}>
        <div data-reveal style={{ textAlign: 'center', marginBottom: '42px' }}>
          <div className="badge-pill" style={{ marginBottom: '14px' }}>
            <HelpCircle size={13} color="#60a5fa" />
            <span>Questions &amp; Answers</span>
          </div>
          <h2
            style={{
              fontSize: 'clamp(28px, 4vw, 44px)',
              letterSpacing: '-0.03em',
              color: '#ffffff',
              marginBottom: '10px',
            }}
          >
            <VariableProximity
              label="Frequently Asked Questions"
              containerRef={sectionRef}
              fromWeight={600}
              toWeight={900}
              accentWords={['Questions']}
              accentColor="#60a5fa"
            />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '15.5px' }}>
            <TextPressure
              text="Everything you need to know about Kloak’s local cryptography, background daemon, and browser integration."
              baseWeight={410}
              maxWeight={800}
            />
          </p>
        </div>

        <div data-reveal style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="glass-panel"
                style={{
                  borderRadius: '18px',
                  borderColor: isOpen ? 'rgba(124, 92, 255, 0.45)' : 'var(--border-subtle)',
                  background: isOpen ? 'rgba(17, 22, 38, 0.96)' : 'rgba(11, 15, 27, 0.86)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    padding: '19px 22px',
                    background: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '15.5px',
                    fontWeight: 650,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                  }}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    color={isOpen ? '#a78bfa' : '#94a3b8'}
                    style={{
                      flexShrink: 0,
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s var(--ease-spring), color 0.2s ease',
                    }}
                  />
                </button>

                <div className={`kloak-accordion-panel ${isOpen ? 'is-open' : ''}`}>
                  <div className="kloak-accordion-inner">
                    <div
                      style={{
                        padding: '0 22px 20px',
                        color: 'var(--text-muted)',
                        fontSize: '14.5px',
                        lineHeight: 1.68,
                      }}
                    >
                      {item.a}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
