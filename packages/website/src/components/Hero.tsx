import React, { useRef, useState } from 'react';
import {
  Download,
  ArrowUpRight,
  Lock,
  Sparkles,
} from 'lucide-react';
import { ChromeIcon } from './BrandIcons';
import {
  GradientAscii,
  VariableProximity,
  TextPressure,
  SpecularButton,
  AppleCarouselStage,
  useGsapHeroEntrance,
  type CipherTelemetry,
  type AppleCarouselSlide,
} from './reactbits';

const HERO_SLIDES: AppleCarouselSlide[] = [
  {
    id: 'quickfill',
    label: 'All-App Quick Autofill',
    badge: 'macOS · Global Hotkey',
    caption: 'Navigate matched accounts across Arc, Terminal, Slack, or native apps with arrow keys.',
    image: './screenshots/macos-quick-autofill.png',
    anchor: '#macos-quickfill',
  },
  {
    id: 'extension',
    label: 'In-Page Browser Fill',
    badge: 'Extension · Shadow DOM',
    caption: 'Fill logins, live 2FA codes, new passwords, or email aliases directly inside Chrome.',
    image: './screenshots/ext-inpage-autofill.png',
    anchor: '#ext-inpage',
  },
  {
    id: 'sessions',
    label: 'Session Watch',
    badge: 'Guardrail · Live Alerts',
    caption: 'Catch expiring OAuth and IAM sessions before losing unsaved work in Linear, AWS, or GitHub.',
    image: './screenshots/ext-popup-sessions.png',
    anchor: '#ext-sessions',
  },
  {
    id: 'vault',
    label: 'Liquid Glass Vault',
    badge: 'macOS · Local AES-256-GCM',
    caption: '3-column workspace with live TOTP countdown rings and per-domain session policies.',
    image: './screenshots/macos-vault-main.png',
    anchor: '#macos-session-watch',
  },
];

export const Hero: React.FC = () => {
  const heroRef = useRef<HTMLElement>(null);
  useGsapHeroEntrance(heroRef);

  const [telemetry, setTelemetry] = useState<CipherTelemetry>({
    ivHex: '9f4a21c8e014',
    cipherPreview: 'a49e01f2b877d31c09e2',
    algo: 'AES-256-GCM',
    blocksGenerated: 1,
  });

  return (
    <section
      id="top"
      ref={heroRef}
      style={{
        position: 'relative',
        overflow: 'hidden',
        paddingTop: '118px',
        paddingBottom: '72px',
        zIndex: 2,
      }}
    >
      {/* Top Gradient ASCII backed by live WebCrypto AES-256-GCM cipher stream */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          height: '780px',
          pointerEvents: 'none',
          zIndex: 0,
          maskImage: 'linear-gradient(to bottom, #000 58%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000 58%, transparent 100%)',
        }}
      >
        <GradientAscii onCipherTelemetry={setTelemetry} />
        {/* Subtle center readability pocket only; wings let GradientAscii shine */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 46% 40% at 50% 34%, rgba(5, 7, 13, 0.62) 0%, rgba(5, 7, 13, 0.16) 66%, transparent 100%)',
          }}
        />
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        {/* Centered Droppy-Style Hero Editorial Block */}
        <div style={{ maxWidth: '880px', margin: '0 auto', textAlign: 'center' }}>
          {/* Live Real Encryption Telemetry Pill */}
          <div
            data-hero-stagger
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '10px',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: 'rgba(11, 16, 30, 0.82)',
              border: '1px solid rgba(124, 92, 255, 0.36)',
              backdropFilter: 'blur(12px)',
              marginBottom: '26px',
              boxShadow: '0 8px 30px -10px rgba(109, 74, 255, 0.45)',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11.5px',
                fontWeight: 700,
                color: '#34d399',
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '9999px',
                  background: '#10b981',
                  boxShadow: '0 0 10px #10b981',
                }}
              />
              {telemetry.algo}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.18)' }}>|</span>
            <span className="font-mono" style={{ fontSize: '11px', color: '#cbd5e1' }}>
              IV <span style={{ color: '#a78bfa' }}>{telemetry.ivHex}</span> · CT{' '}
              <span style={{ color: '#67e8f9' }}>{telemetry.cipherPreview}…</span>
            </span>
            <span
              className="font-mono hide-mobile"
              style={{
                fontSize: '10px',
                padding: '2px 7px',
                borderRadius: '9999px',
                background: 'rgba(255,255,255,0.06)',
                color: '#94a3b8',
              }}
            >
              #{String(telemetry.blocksGenerated).padStart(4, '0')} LIVE
            </span>
          </div>

          {/* Title with VariableProximity */}
          <h1
            data-hero-stagger
            style={{
              fontSize: 'clamp(40px, 6.2vw, 76px)',
              lineHeight: 1.01,
              letterSpacing: '-0.036em',
              color: '#ffffff',
              marginBottom: '22px',
            }}
          >
            <VariableProximity
              label="Your Secrets, Sealed. Right on Your Mac."
              containerRef={heroRef}
              fromWeight={640}
              toWeight={900}
              fromOpsz={42}
              toOpsz={120}
              radius={150}
              accentWords={['Sealed.', 'Mac.']}
              accentColor="#a78bfa"
            />
          </h1>

          {/* Slogan with TextPressure */}
          <p
            data-hero-stagger
            style={{
              fontSize: 'clamp(16.5px, 2.05vw, 20.5px)',
              lineHeight: 1.6,
              color: '#b4c0d4',
              maxWidth: '720px',
              margin: '0 auto 34px',
            }}
          >
            <TextPressure
              text="All-app quick autofill, live TOTP authenticators, and session expiration watch — locked locally with Touch ID across macOS and your browser."
              baseWeight={430}
              maxWeight={820}
              baseWidth={96}
              maxWidth={132}
              radius={125}
            />
          </p>

          {/* Specular Button CTA Row */}
          <div
            data-hero-stagger
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              flexWrap: 'wrap',
              marginBottom: '26px',
            }}
          >
            <SpecularButton
              href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
              variant="primary"
              size="lg"
            >
              <Download size={17} />
              <span>Download macOS App (.dmg)</span>
              <ArrowUpRight size={17} data-spec-icon />
            </SpecularButton>

            <SpecularButton
              href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
              target="_blank"
              rel="noopener noreferrer"
              variant="emerald"
              size="lg"
            >
              <ChromeIcon size={17} />
              <span>Add Browser Extension</span>
              <ArrowUpRight size={17} data-spec-icon />
            </SpecularButton>
          </div>

          {/* Product Quick Links */}
          <div
            data-hero-stagger
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '20px',
              flexWrap: 'wrap',
              fontSize: '13px',
              color: 'var(--text-muted)',
              marginBottom: '36px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Lock size={13} color="#a78bfa" />
              AES-256-GCM &amp; Argon2id
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={13} color="#34d399" />
              Zero Cloud Servers or Telemetry
            </span>
            <a
              href="#macos-app"
              style={{ color: '#cbd5e1', textDecoration: 'underline', textUnderlineOffset: '4px' }}
            >
              Explore macOS Features
            </a>
            <a
              href="#browser-extension"
              style={{ color: '#cbd5e1', textDecoration: 'underline', textUnderlineOffset: '4px' }}
            >
              Explore Browser Extension
            </a>
          </div>
        </div>

        {/* Apple-Design Auto-Advancing Hero Showcase Stage */}
        <div data-hero-stagger style={{ maxWidth: '1060px', margin: '0 auto' }}>
          <AppleCarouselStage slides={HERO_SLIDES} intervalMs={5000} accent="purple" />
        </div>
      </div>
    </section>
  );
};
