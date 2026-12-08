import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ChevronDown,
  Download,
  ShieldCheck,
  ArrowUpRight,
  Lock,
  Sparkles,
  Laptop,
  Puzzle,
  Menu,
  X,
} from 'lucide-react';
import { KloakLogo } from '../KloakLogo';
import { GitHubIcon, ChromeIcon } from '../BrandIcons';
import { SpecularButton } from './SpecularButton';

interface NavLinkItem {
  label: string;
  href: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'macOS App', href: '#macos-app' },
  { label: 'Extension', href: '#browser-extension' },
  { label: 'Generator', href: '#generator' },
  { label: 'Compare', href: '#compare' },
  { label: 'Privacy', href: 'privacy.html' },
];

export const CardNav: React.FC = () => {
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const cardsContainerRef = useRef<HTMLDivElement>(null);

  // Close drawer on Escape or click outside
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDownloadOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) {
        setDownloadOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  // GSAP stagger entrance on drawer cards whenever opened
  useEffect(() => {
    if (!downloadOpen || !cardsContainerRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const cards = cardsContainerRef.current.querySelectorAll('.cardnav-card');
    gsap.fromTo(
      cards,
      { opacity: 0, y: 12, scale: 0.97 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.42,
        stagger: 0.06,
        ease: 'power3.out',
      },
    );
  }, [downloadOpen]);

  const closeAll = () => {
    setDownloadOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <header
      style={{
        position: 'fixed',
        top: 14,
        left: 0,
        right: 0,
        zIndex: 60,
        padding: '0 16px',
        pointerEvents: 'none',
      }}
    >
      <div
        ref={shellRef}
        className={`cardnav-shell ${downloadOpen ? 'is-open' : ''}`}
        style={{ pointerEvents: 'auto' }}
      >
        {/* Top Single-Row Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '8px 10px 8px 14px',
          }}
        >
          {/* Left Brand */}
          <a
            href="#top"
            onClick={closeAll}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '9px',
              textDecoration: 'none',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '16.5px',
              letterSpacing: '-0.025em',
            }}
          >
            <KloakLogo size={26} withGlow />
            <span>Kloak</span>
            <span
              className="font-mono hide-mobile"
              style={{
                fontSize: '10px',
                fontWeight: 650,
                padding: '2px 7px',
                borderRadius: '9999px',
                background: 'rgba(124, 92, 255, 0.16)',
                border: '1px solid rgba(124, 92, 255, 0.34)',
                color: '#d8b4fe',
              }}
            >
              v1.2.1
            </span>
          </a>

          {/* Center Product Navigation */}
          <nav
            className="hide-mobile"
            aria-label="Primary navigation"
            style={{ display: 'flex', alignItems: 'center', gap: '2px' }}
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={closeAll}
                className="cardnav-link-pill"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: GitHub + Expanding Download Tab Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <SpecularButton
              href="https://github.com/naetikarvind/kloak"
              target="_blank"
              rel="noopener noreferrer"
              variant="ghost"
              size="sm"
              className="hide-mobile"
              ariaLabel="Kloak on GitHub"
            >
              <GitHubIcon size={14} />
              <span>GitHub</span>
            </SpecularButton>

            {/* Expanding Download Tab Button */}
            <SpecularButton
              variant="primary"
              size="sm"
              onClick={() => {
                setMobileMenuOpen(false);
                setDownloadOpen((v) => !v);
              }}
              ariaExpanded={downloadOpen}
              ariaLabel="Toggle Download Card Navigation"
              style={{
                padding: '8px 13px 8px 15px',
                boxShadow: downloadOpen
                  ? '0 0 0 2px rgba(167, 139, 250, 0.45), 0 14px 32px -8px rgba(109, 74, 255, 0.7)'
                  : undefined,
              }}
            >
              <Download size={14} />
              <span>Download</span>
              <ChevronDown
                size={14}
                style={{
                  transform: downloadOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </SpecularButton>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => {
                setDownloadOpen(false);
                setMobileMenuOpen((v) => !v);
              }}
              aria-label="Toggle Menu"
              className="mobile-menu-trigger"
              style={{
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                width: '34px',
                height: '34px',
                borderRadius: '9999px',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.06)',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Links Collapse */}
        {mobileMenuOpen && (
          <div
            style={{
              padding: '6px 14px 14px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={closeAll}
                className="cardnav-link-pill"
                style={{ display: 'block', padding: '10px 12px' }}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}

        {/* Expanding CardNav Download Drawer */}
        <div className={`cardnav-drawer ${downloadOpen ? 'is-open' : ''}`}>
          <div className="cardnav-drawer-inner">
            <div
              style={{
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                paddingTop: '10px',
              }}
            >
              <div ref={cardsContainerRef} className="cardnav-cards-grid">
                {/* Card 1: macOS Desktop App */}
                <div
                  className="cardnav-card"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(109, 74, 255, 0.22) 0%, rgba(17, 22, 42, 0.94) 100%)',
                    borderColor: 'rgba(139, 92, 246, 0.34)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '10px',
                      }}
                    >
                      <span
                        className="font-mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#ddd6fe',
                          letterSpacing: '0.06em',
                        }}
                      >
                        <Laptop size={13} color="#a78bfa" />
                        MACOS DESKTOP
                      </span>
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '10px',
                          padding: '2px 7px',
                          borderRadius: '9999px',
                          background: 'rgba(139, 92, 246, 0.22)',
                          color: '#e9d5ff',
                        }}
                      >
                        v1.2.1 .dmg
                      </span>
                    </div>
                    <div
                      style={{
                        fontWeight: 750,
                        fontSize: '16px',
                        color: '#ffffff',
                        marginBottom: '6px',
                      }}
                    >
                      Kloak for macOS
                    </div>
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: '#cbd5e1',
                        lineHeight: 1.5,
                      }}
                    >
                      All-App Quick Autofill Popup, Liquid Glass Vault, Touch ID, Session Watch &amp; UDS LaunchAgent daemon.
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <SpecularButton
                      href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
                      variant="primary"
                      size="sm"
                      onClick={closeAll}
                    >
                      <Download size={13} />
                      <span>Download .dmg</span>
                      <ArrowUpRight size={13} data-spec-icon />
                    </SpecularButton>
                    <a
                      href="#macos-app"
                      onClick={closeAll}
                      style={{
                        fontSize: '12px',
                        color: '#c4b5fd',
                        textDecoration: 'none',
                        fontWeight: 600,
                      }}
                    >
                      Features →
                    </a>
                  </div>
                </div>

                {/* Card 2: Browser Extension */}
                <div
                  className="cardnav-card"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(16, 185, 129, 0.2) 0%, rgba(11, 27, 29, 0.94) 100%)',
                    borderColor: 'rgba(52, 211, 153, 0.34)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '10px',
                      }}
                    >
                      <span
                        className="font-mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#a7f3d0',
                          letterSpacing: '0.06em',
                        }}
                      >
                        <Puzzle size={13} color="#34d399" />
                        CHROMIUM MV3
                      </span>
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '10px',
                          padding: '2px 7px',
                          borderRadius: '9999px',
                          background: 'rgba(16, 185, 129, 0.22)',
                          color: '#d1fae5',
                        }}
                      >
                        &lt; 8ms IPC
                      </span>
                    </div>
                    <div
                      style={{
                        fontWeight: 750,
                        fontSize: '16px',
                        color: '#ffffff',
                        marginBottom: '6px',
                      }}
                    >
                      Browser Extension
                    </div>
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: '#cbd5e1',
                        lineHeight: 1.5,
                      }}
                    >
                      Shadow-DOM inline autofill, live TOTP rings, per-tab Session Watch &amp; phishing-aware passkey fill.
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <SpecularButton
                      href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="emerald"
                      size="sm"
                      onClick={closeAll}
                    >
                      <ChromeIcon size={13} />
                      <span>Web Store</span>
                      <ArrowUpRight size={13} data-spec-icon />
                    </SpecularButton>
                    <a
                      href="https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.2.1.zip"
                      onClick={closeAll}
                      style={{
                        fontSize: '12px',
                        color: '#a7f3d0',
                        textDecoration: 'none',
                        fontWeight: 600,
                      }}
                    >
                      .zip Build
                    </a>
                  </div>
                </div>

                {/* Card 3: Security, Release Notes & Open Source */}
                <div
                  className="cardnav-card"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(59, 130, 246, 0.16) 0%, rgba(13, 18, 33, 0.94) 100%)',
                    borderColor: 'rgba(96, 165, 250, 0.28)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '10px',
                      }}
                    >
                      <span
                        className="font-mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#bfdbfe',
                          letterSpacing: '0.06em',
                        }}
                      >
                        <Lock size={13} color="#60a5fa" />
                        ZERO-KNOWLEDGE
                      </span>
                      <Sparkles size={13} color="#38bdf8" />
                    </div>
                    <div
                      style={{
                        fontWeight: 750,
                        fontSize: '16px',
                        color: '#ffffff',
                        marginBottom: '6px',
                      }}
                    >
                      Inspect &amp; Verify
                    </div>
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: '#cbd5e1',
                        lineHeight: 1.5,
                      }}
                    >
                      100% open source under MIT. Audit AES-256-GCM cryptography, Argon2id key derivation &amp; local IPC.
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <SpecularButton
                      href="#downloads"
                      variant="dark"
                      size="sm"
                      onClick={closeAll}
                    >
                      <span>All Releases</span>
                      <ArrowUpRight size={13} data-spec-icon />
                    </SpecularButton>
                    <a
                      href="privacy.html"
                      onClick={closeAll}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '12px',
                        color: '#34d399',
                        textDecoration: 'none',
                        fontWeight: 600,
                      }}
                    >
                      <ShieldCheck size={13} />
                      Privacy
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive style helper for CardNav mobile button */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-menu-trigger {
            display: inline-flex !important;
          }
        }
      `}</style>
    </header>
  );
};
