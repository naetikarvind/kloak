import React, { useRef, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Puzzle,
  Sparkles,
  PanelRight,
  KeyRound,
  Wand2,
  ArrowUpRight,
  Lock,
  Layers,
  UploadCloud,
} from 'lucide-react';
import { ChromeIcon } from './BrandIcons';
import {
  VariableProximity,
  TextPressure,
  SpecularButton,
  SpotlightCard,
  useGsapSectionReveal,
} from './reactbits';

type ExtensionPopupTab = 'sessions' | 'sidepanel' | 'vault' | 'generator';

interface PopupViewMeta {
  id: ExtensionPopupTab;
  label: string;
  image: string;
  badge: string;
  title: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

const POPUP_VIEWS: PopupViewMeta[] = [
  {
    id: 'sessions',
    label: 'Session Watch',
    image: './screenshots/ext-popup-sessions.png',
    badge: 'GUARDRAIL ACTIVE',
    title: 'Per-Tab Session Expiration Watch',
    desc: 'Isolates session state by cookie store and tab so duplicate tabs never trigger false cross-tab banners. Click Renew or Sign In directly from the alert.',
    icon: ShieldAlert,
  },
  {
    id: 'sidepanel',
    label: 'Side Panel',
    image: './screenshots/ext-sidepanel-session.png',
    badge: 'LIVE SIDE PANEL',
    title: 'Docked Chrome Side Panel',
    desc: 'Keep credentials, TOTP rings, and live session telemetry docked beside multi-step cloud consoles and developer portals.',
    icon: PanelRight,
  },
  {
    id: 'vault',
    label: 'Toolbar Vault',
    image: './screenshots/ext-popup-vault.png',
    badge: 'SUGGESTED FOR TAB',
    title: 'Context-Aware Toolbar Popup',
    desc: 'Instantly surfaces matching domain logins, one-click Fill / Copy Pass buttons, and live 2FA codes locked inside your macOS helper.',
    icon: KeyRound,
  },
  {
    id: 'generator',
    label: 'Generator Popup',
    image: './screenshots/ext-popup-generator.png',
    badge: 'CSPRNG + ALIAS',
    title: 'Instant Password & Alias Minting',
    desc: 'Generate cryptographic passwords or disposable masked aliases during sign-up and save them directly to your local vault.',
    icon: Wand2,
  },
];

const INPAGE_CAPABILITIES = [
  {
    tag: 'FILL ALL · USER · PASS',
    title: 'Instant One-Click Field Injection',
    desc: 'Select individual accounts like naetik.arvind@gmail.com to Fill All at once or copy USER and PASS separately inside the floating bar.',
  },
  {
    tag: 'AUTHENTICATOR · 2FA RING',
    title: 'Live TOTP Countdown & Copy',
    desc: 'Displays your rotating 6-digit 2FA token with a live emerald timer ring right next to the sign-in form so you never reach for your phone.',
  },
  {
    tag: 'NEW PASS · MASK ALIAS',
    title: 'Sign-Up Ready Privacy Tools',
    desc: 'Mint a fresh high-entropy password with New Pass or shield your real inbox with Mask Alias directly from the form popover.',
  },
  {
    tag: '0% RISK · VERIFIED',
    title: 'Strict Hostname Phishing Shield',
    desc: 'Validates exact domain origins before surfacing credentials, flagging homograph or spoofed login forms automatically.',
  },
];

export const ExtensionShowcaseSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);

  const [inpageIdx, setInpageIdx] = useState(0);
  const [popupTab, setPopupTab] = useState<ExtensionPopupTab>('sessions');

  const activePopup = POPUP_VIEWS.find((v) => v.id === popupTab) || POPUP_VIEWS[0];

  return (
    <section
      id="browser-extension"
      ref={sectionRef}
      className="droppy-section"
      style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        background:
          'linear-gradient(180deg, rgba(6, 20, 22, 0.42) 0%, rgba(5, 7, 13, 0.25) 55%, rgba(8, 12, 24, 0.5) 100%)',
      }}
    >
      <div className="container">
        {/* Product 2 Editorial Header */}
        <div data-reveal style={{ textAlign: 'center', maxWidth: '840px', margin: '0 auto 76px' }}>
          <div
            className="badge-pill"
            style={{
              marginBottom: '16px',
              background: 'rgba(16, 185, 129, 0.12)',
              borderColor: 'rgba(52, 211, 153, 0.36)',
              color: '#a7f3d0',
            }}
          >
            <Puzzle size={13} color="#34d399" />
            <span>Product 02 · Browser Extension (Manifest V3)</span>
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
              label="Instant in Chrome, Arc, Brave & Edge."
              containerRef={sectionRef}
              fromWeight={600}
              toWeight={900}
              fromOpsz={32}
              toOpsz={104}
              accentWords={['Chrome,', 'Edge.']}
              accentColor="#34d399"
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
              text="Connects at sub-8ms over local Native Messaging to KloakHelper — bringing Shadow-DOM autofill and per-tab Session Watch right to your tabs."
              baseWeight={410}
              maxWeight={800}
            />
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <SpecularButton
              href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
              target="_blank"
              rel="noopener noreferrer"
              variant="emerald"
              size="md"
            >
              <ChromeIcon size={15} />
              <span>Install from Chrome Web Store</span>
              <ArrowUpRight size={15} data-spec-icon />
            </SpecularButton>

            <SpecularButton
              href="https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.2.1.zip"
              variant="dark"
              size="md"
            >
              <span>Download Extension (.zip)</span>
              <ArrowUpRight size={15} data-spec-icon />
            </SpecularButton>
          </div>
        </div>

        {/* CHAPTER 1: In-Page Shadow DOM Autofill & Phishing Shield */}
        <div data-reveal className="droppy-chapter-grid" style={{ marginBottom: '96px' }}>
          <div className="droppy-copy-col">
            <div
              className="badge-pill"
              style={{
                marginBottom: '14px',
                background: 'rgba(16, 185, 129, 0.12)',
                borderColor: 'rgba(52, 211, 153, 0.34)',
                color: '#a7f3d0',
              }}
            >
              <ShieldCheck size={13} color="#34d399" />
              <span>Shadow-DOM Inline Autofill</span>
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
                label="Fill Secrets Without Touching Host Page Scripts."
                containerRef={sectionRef}
                fromWeight={600}
                toWeight={880}
                accentWords={['Secrets', 'Scripts.']}
                accentColor="#34d399"
              />
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', lineHeight: 1.65, marginBottom: '22px' }}>
              <TextPressure
                text="Rendered in a closed Shadow-DOM container right below login inputs — verified against exact origin hostnames before any secret leaves memory."
                baseWeight={400}
                maxWeight={780}
              />
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {INPAGE_CAPABILITIES.map((cap, idx) => {
                const active = idx === inpageIdx;
                return (
                  <button
                    key={cap.tag}
                    type="button"
                    onClick={() => setInpageIdx(idx)}
                    className={`droppy-feature-pill ${active ? 'is-active-emerald' : ''}`}
                  >
                    <div
                      className="font-mono"
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        color: active ? '#6ee7b7' : '#94a3b8',
                        letterSpacing: '0.06em',
                        marginBottom: '4px',
                      }}
                    >
                      {cap.tag}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '14.5px', color: '#ffffff', marginBottom: '3px' }}>
                      {cap.title}
                    </div>
                    <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.5 }}>
                      {cap.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="droppy-media-stage">
            <div className="droppy-media-viewport">
              <img
                src="./screenshots/ext-inpage-autofill.png"
                alt="Kloak Browser Extension Shadow-DOM In-Page Autofill Overlay showing Fill All, live Authenticator code, New Pass, Mask Alias, and 0% Risk verification"
                className="droppy-media-img"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* CHAPTER 2: Per-Tab Session Watch, Side Panel, Vault & Generator Popups */}
        <div data-reveal className="droppy-chapter-grid is-reversed" style={{ marginBottom: '78px' }}>
          <div className="droppy-media-stage">
            {/* Interactive 4-Tab Popup Explorer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexWrap: 'wrap',
                padding: '6px 8px 10px',
              }}
            >
              {POPUP_VIEWS.map((view) => {
                const Icon = view.icon;
                const active = view.id === popupTab;
                return (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => setPopupTab(view.id)}
                    className={`specular-btn specular-btn-sm ${
                      active ? 'specular-btn-emerald' : 'specular-btn-dark'
                    }`}
                    style={{ fontSize: '12px', padding: '7px 12px' }}
                  >
                    <Icon size={13} color={active ? '#a7f3d0' : '#94a3b8'} />
                    <span>{view.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="droppy-media-viewport">
              <img
                key={activePopup.id}
                src={activePopup.image}
                alt={activePopup.title}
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
                background: 'rgba(16, 185, 129, 0.12)',
                borderColor: 'rgba(52, 211, 153, 0.34)',
                color: '#a7f3d0',
              }}
            >
              <Sparkles size={13} color="#34d399" />
              <span>Toolbar &amp; Session Guardrail</span>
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
                label="Per-Tab Sessions, Live Side Panel & Toolbar Suite."
                containerRef={sectionRef}
                fromWeight={600}
                toWeight={880}
                accentWords={['Sessions,', 'Suite.']}
                accentColor="#34d399"
              />
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', lineHeight: 1.65, marginBottom: '22px' }}>
              <TextPressure
                text="Switch between the four toolbar views on the left — every tab maintains its own isolated session monitor, quick generator, and side panel."
                baseWeight={400}
                maxWeight={780}
              />
            </p>

            {/* Active Popup Card Detail */}
            <div
              key={activePopup.id}
              className="kloak-vault-swap"
              style={{
                padding: '20px',
                borderRadius: '18px',
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(52, 211, 153, 0.28)',
                marginBottom: '16px',
              }}
            >
              <div
                className="font-mono"
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color: '#6ee7b7',
                  letterSpacing: '0.07em',
                  marginBottom: '6px',
                }}
              >
                {activePopup.badge}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 750, color: '#ffffff', marginBottom: '8px' }}>
                {activePopup.title}
              </div>
              <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: 1.6 }}>
                {activePopup.desc}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {POPUP_VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => setPopupTab(view.id)}
                  className="kloak-kbd"
                  style={{
                    cursor: 'pointer',
                    padding: '5px 10px',
                    background:
                      view.id === popupTab ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255,255,255,0.05)',
                    borderColor:
                      view.id === popupTab ? 'rgba(52, 211, 153, 0.5)' : 'rgba(255,255,255,0.1)',
                    color: view.id === popupTab ? '#a7f3d0' : '#94a3b8',
                  }}
                >
                  {view.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* "And more inside the extension" Strip */}
        <div data-reveal>
          <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <h4 style={{ fontSize: '22px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
              <VariableProximity
                label="Built for multi-tab velocity."
                containerRef={sectionRef}
                fromWeight={640}
                toWeight={900}
                accentWords={['velocity.']}
                accentColor="#34d399"
              />
            </h4>
            <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              Chrome · Arc · Brave · Edge · Opera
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
                icon: Layers,
                title: 'Per-Tab Session Isolation',
                desc: 'Multi-tab sessions on the same origin keep isolated cookieStore & tab state without duplicate alerts.',
                color: '#34d399',
              },
              {
                icon: Lock,
                title: 'Zero Plaintext in Chrome',
                desc: 'Extension queries KloakHelper over UDS/Native Messaging — master keys never enter browser memory.',
                color: '#22d3ee',
              },
              {
                icon: ShieldCheck,
                title: 'Keyboard Shortcut Cmd+Shift+L',
                desc: 'Summon autofill or lock vaults instantly from any text input across single-page apps.',
                color: '#a78bfa',
              },
              {
                icon: UploadCloud,
                title: 'Universal 1-Click Import',
                desc: 'Migrate from 1Password, Bitwarden, LastPass, KeePassXC, or Chrome CSV in seconds.',
                color: '#60a5fa',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <SpotlightCard
                  key={card.title}
                  spotlightColor="rgba(16, 185, 129, 0.16)"
                  style={{ padding: '20px' }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.28)',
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
