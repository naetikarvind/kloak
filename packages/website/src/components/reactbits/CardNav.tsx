import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, ChevronDown, Download, Laptop, Menu, Puzzle, X } from 'lucide-react';
import { KloakLogo } from '../KloakLogo';
import { ChromeIcon, GitHubIcon } from '../BrandIcons';
import { SpecularButton } from './SpecularButton';

type DropdownPanel = 'macos' | 'extension' | null;

interface DrawerSection {
  heading: string;
  links: { label: string; desc: string; href: string; external?: boolean }[];
}

interface PanelConfig {
  id: Exclude<DropdownPanel, null>;
  title: string;
  subtitle: string;
  accent: string;
  cardBg: string;
  borderColor: string;
  ctaLabel: string;
  ctaHref: string;
  ctaExternal?: boolean;
  ctaVariant: 'primary' | 'emerald';
  sections: DrawerSection[];
}

const PANELS: Record<Exclude<DropdownPanel, null>, PanelConfig> = {
  macos: {
    id: 'macos',
    title: 'Kloak for macOS',
    subtitle: 'Native SwiftUI vault, All-App Quick Autofill & Session Watch bundled cleanly with the LaunchAgent helper.',
    accent: '#a78bfa',
    cardBg: 'linear-gradient(155deg, rgba(109, 74, 255, 0.2) 0%, rgba(16, 19, 36, 0.96) 100%)',
    borderColor: 'rgba(139, 92, 246, 0.34)',
    ctaLabel: 'Download .dmg',
    ctaHref: 'https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg',
    ctaVariant: 'primary',
    sections: [
      {
        heading: 'Core Features',
        links: [
          {
            label: 'All-App Quick Autofill',
            desc: 'Arrow-key grid & live 2FA across every app',
            href: '#macos-quickfill',
          },
          {
            label: 'Session Watch',
            desc: 'Draft warnings & OAuth refresh guardrails',
            href: '#macos-session-watch',
          },
          {
            label: 'Password Health',
            desc: 'Local duplicate, weak & 2FA audit',
            href: '#macos-health',
          },
        ],
      },
      {
        heading: 'Platform Architecture',
        links: [
          {
            label: '3-Layer Encryption Engine',
            desc: 'Argon2id + AES-256-GCM + Touch ID Enclave',
            href: '#architecture',
          },
          {
            label: 'macOS Release Notes',
            desc: 'macOS Universal Apple Silicon + Intel build',
            href: '#downloads',
          },
        ],
      },
    ],
  },
  extension: {
    id: 'extension',
    title: 'Browser Extension',
    subtitle: 'Manifest V3 companion for Chrome, Arc, Brave, Edge & Opera over sub-8ms local UDS IPC.',
    accent: '#34d399',
    cardBg: 'linear-gradient(155deg, rgba(16, 185, 129, 0.18) 0%, rgba(11, 24, 28, 0.96) 100%)',
    borderColor: 'rgba(52, 211, 153, 0.34)',
    ctaLabel: 'Chrome Web Store',
    ctaHref: 'https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod',
    ctaExternal: true,
    ctaVariant: 'emerald',
    sections: [
      {
        heading: 'Browser Experiences',
        links: [
          {
            label: 'Shadow-DOM Inline Autofill',
            desc: 'Fill All, live TOTP ring & domain risk verification',
            href: '#ext-inpage',
          },
          {
            label: 'Per-Tab Session Watch',
            desc: 'Cookie-store isolated alerts & 1-click renew',
            href: '#ext-sessions',
          },
          {
            label: 'Side Panel & Toolbar Vault',
            desc: 'Docked credentials and instant popup search',
            href: '#ext-sessions',
          },
        ],
      },
      {
        heading: 'Installation',
        links: [
          {
            label: 'Manual .zip Package (v1.3)',
            desc: 'Side-load v1.3 directly in any Chromium fork',
            href: 'https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.3.zip',
          },
          {
            label: 'Setup Checklist',
            desc: 'Connect Native Messaging in two steps',
            href: '#downloads',
          },
        ],
      },
    ],
  },
};

export const CardNav: React.FC = () => {
  const [activePanel, setActivePanel] = useState<DropdownPanel>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const shellRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const hoverSwitchRef = useRef<{ panel: DropdownPanel; at: number }>({
    panel: null,
    at: 0,
  });

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePanel(null);
        setIsPinned(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) {
        setActivePanel(null);
        setIsPinned(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      clearCloseTimer();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    if (!activePanel || !contentRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const cols = contentRef.current.querySelectorAll('.nav-openup-stagger');
    gsap.fromTo(
      cols,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.28, stagger: 0.05, ease: 'power2.out' },
    );
  }, [activePanel]);

  const handleTriggerEnter = (panel: Exclude<DropdownPanel, null>) => {
    clearCloseTimer();
    if (activePanel !== panel) {
      hoverSwitchRef.current = { panel, at: performance.now() };
      setActivePanel(panel);
    }
  };

  const handleShellLeave = () => {
    if (isPinned) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActivePanel(null);
      hoverSwitchRef.current = { panel: null, at: 0 };
    }, 180);
  };

  const handleTriggerClick = (panel: Exclude<DropdownPanel, null>) => {
    clearCloseTimer();
    const recentlyHoverSwitched =
      hoverSwitchRef.current.panel === panel &&
      performance.now() - hoverSwitchRef.current.at < 1200;

    if (activePanel === panel && isPinned && !recentlyHoverSwitched) {
      setActivePanel(null);
      setIsPinned(false);
    } else {
      setActivePanel(panel);
      setIsPinned(true);
    }
    hoverSwitchRef.current = { panel: null, at: 0 };
  };

  const closeAll = () => {
    clearCloseTimer();
    setActivePanel(null);
    setIsPinned(false);
    setMobileMenuOpen(false);
  };

  const currentPanel = activePanel ? PANELS[activePanel] : null;
  const isOpen = Boolean(currentPanel);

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
        onMouseLeave={handleShellLeave}
        onMouseEnter={clearCloseTimer}
        className={`cardnav-shell ${isOpen ? 'is-open' : ''}`}
        style={{ pointerEvents: 'auto' }}
      >
        {/* Top Row: Brand Left · (macOS App ▾ · Extension ▾ · Generator · Compare · Privacy) · Download Right */}
        <div className="cardnav-topbar">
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
            <KloakLogo size={25} withGlow />
            <span>Kloak</span>
          </a>

          {/* Center Nav Row */}
          <nav
            className="hide-mobile"
            aria-label="Primary navigation"
            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            {/* Open-up Trigger: macOS App */}
            <button
              type="button"
              onMouseEnter={() => handleTriggerEnter('macos')}
              onClick={() => handleTriggerClick('macos')}
              aria-expanded={activePanel === 'macos'}
              className={`nav-item-trigger ${activePanel === 'macos' ? 'is-open' : ''}`}
            >
              <span>macOS App</span>
              <ChevronDown size={13} className="nav-chevron" />
            </button>

            {/* Open-up Trigger: Browser Extension */}
            <button
              type="button"
              onMouseEnter={() => handleTriggerEnter('extension')}
              onClick={() => handleTriggerClick('extension')}
              aria-expanded={activePanel === 'extension'}
              className={`nav-item-trigger ${activePanel === 'extension' ? 'is-open' : ''}`}
            >
              <span>Browser Extension</span>
              <ChevronDown size={13} className="nav-chevron" />
            </button>

            {/* Normal Direct Nav Links */}
            <a
              href="#generator"
              onMouseEnter={() => !isPinned && setActivePanel(null)}
              onClick={closeAll}
              className="nav-item-link"
            >
              Generator
            </a>

            <a
              href="#compare"
              onMouseEnter={() => !isPinned && setActivePanel(null)}
              onClick={closeAll}
              className="nav-item-link"
            >
              Compare
            </a>

            <a
              href="privacy.html"
              onMouseEnter={() => !isPinned && setActivePanel(null)}
              onClick={closeAll}
              className="nav-item-link"
            >
              Privacy
            </a>
          </nav>

          {/* Right Cluster: GitHub + Download Specular CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <a
              href="https://github.com/naetikarvind/kloak"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Kloak on GitHub"
              className="nav-github-pill hide-mobile"
            >
              <GitHubIcon size={15} />
            </a>

            <SpecularButton
              href="#downloads"
              onClick={closeAll}
              variant="primary"
              size="sm"
              style={{
                borderRadius: '11px',
                padding: '8px 15px',
                fontSize: '13.5px',
                height: '38px',
              }}
            >
              <Download size={14} />
              <span>Download</span>
            </SpecularButton>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="mobile-menu-trigger"
              style={{
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '10px',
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

        {/* Mobile Menu Collapse */}
        {mobileMenuOpen && (
          <div
            style={{
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '10px 14px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            {[
              { label: 'macOS App Features', href: '#macos-app' },
              { label: 'Browser Extension Features', href: '#browser-extension' },
              { label: 'Generator', href: '#generator' },
              { label: 'Compare', href: '#compare' },
              { label: 'Privacy', href: 'privacy.html' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={closeAll}
                className="nav-item-link"
                style={{ padding: '10px 12px', display: 'block' }}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}

        {/* Expanding Open-Up Drawer inside Navbar for macOS App / Browser Extension */}
        <div className={`cardnav-drawer ${isOpen ? 'is-open' : ''}`}>
          <div className="cardnav-drawer-inner">
            {currentPanel && (
              <div
                ref={contentRef}
                style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  padding: '14px',
                }}
              >
                <div className="nav-openup-grid">
                  {/* Left Highlight Summary Card */}
                  <div
                    className="nav-openup-stagger"
                    style={{
                      borderRadius: '14px',
                      padding: '18px',
                      background: currentPanel.cardBg,
                      border: `1px solid ${currentPanel.borderColor}`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: currentPanel.accent,
                          marginBottom: '8px',
                          letterSpacing: '0.06em',
                        }}
                        className="font-mono"
                      >
                        {currentPanel.id === 'macos' ? (
                          <Laptop size={14} color={currentPanel.accent} />
                        ) : (
                          <Puzzle size={14} color={currentPanel.accent} />
                        )}
                        <span>{currentPanel.id === 'macos' ? 'MACOS DESKTOP' : 'CHROMIUM MV3'}</span>
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 750, color: '#ffffff', marginBottom: '6px' }}>
                        {currentPanel.title}
                      </div>
                      <p style={{ fontSize: '13px', color: '#cbd5e1', lineHeight: 1.55 }}>
                        {currentPanel.subtitle}
                      </p>
                    </div>

                    <SpecularButton
                      href={currentPanel.ctaHref}
                      target={currentPanel.ctaExternal ? '_blank' : undefined}
                      rel={currentPanel.ctaExternal ? 'noopener noreferrer' : undefined}
                      variant={currentPanel.ctaVariant}
                      size="sm"
                      onClick={closeAll}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      {currentPanel.id === 'macos' ? (
                        <Download size={13} />
                      ) : (
                        <ChromeIcon size={13} />
                      )}
                      <span>{currentPanel.ctaLabel}</span>
                      <ArrowUpRight size={13} data-spec-icon />
                    </SpecularButton>
                  </div>

                  {/* Structured Feature & Resource Columns */}
                  {currentPanel.sections.map((sec) => (
                    <div key={sec.heading} className="nav-openup-stagger" style={{ padding: '4px 6px' }}>
                      <div
                        className="font-mono"
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          color: '#64748b',
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          marginBottom: '10px',
                        }}
                      >
                        {sec.heading}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {sec.links.map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            onClick={closeAll}
                            className="nav-openup-link"
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span style={{ fontSize: '14px', fontWeight: 650, color: '#f8fafc' }}>
                                {link.label}
                              </span>
                              <ArrowUpRight size={13} color={currentPanel.accent} className="nav-openup-arrow" />
                            </div>
                            <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                              {link.desc}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
