import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';
import { KloakLogo } from '../KloakLogo';
import { SpecularButton } from './SpecularButton';

interface NavCardGroup {
  label: string;
  bg: string;
  borderColor: string;
  links: { label: string; href: string; external?: boolean }[];
}

const CARD_NAV_GROUPS: NavCardGroup[] = [
  {
    label: 'macOS App',
    bg: '#16112b',
    borderColor: 'rgba(139, 92, 246, 0.28)',
    links: [
      { label: 'All-App Quickfill', href: '#macos-quickfill' },
      { label: 'Session Watch', href: '#macos-session-watch' },
      { label: 'Password Health', href: '#macos-health' },
    ],
  },
  {
    label: 'Extension',
    bg: '#0c2023',
    borderColor: 'rgba(52, 211, 153, 0.26)',
    links: [
      { label: 'Inline Autofill', href: '#ext-inpage' },
      { label: 'Session Alerts', href: '#ext-sessions' },
      { label: 'CSPRNG Generator', href: '#generator' },
    ],
  },
  {
    label: 'Get Kloak',
    bg: '#1c1833',
    borderColor: 'rgba(167, 139, 250, 0.26)',
    links: [
      {
        label: 'macOS (.dmg)',
        href: 'https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg',
      },
      {
        label: 'Chrome Web Store',
        href: 'https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod',
        external: true,
      },
      { label: 'Compare Matrix', href: '#compare' },
      { label: 'Privacy Policy', href: 'privacy.html' },
    ],
  },
];

export const CardNav: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const cardsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !cardsContainerRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const cards = cardsContainerRef.current.querySelectorAll('.cardnav-card');
    gsap.fromTo(
      cards,
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: 0.38,
        stagger: 0.06,
        ease: 'power3.out',
      },
    );
  }, [isOpen]);

  return (
    <header
      style={{
        position: 'fixed',
        top: 16,
        left: 0,
        right: 0,
        zIndex: 60,
        padding: '0 16px',
        pointerEvents: 'none',
      }}
    >
      <div
        ref={shellRef}
        className={`cardnav-shell ${isOpen ? 'is-open' : ''}`}
        style={{ pointerEvents: 'auto' }}
      >
        {/* React Bits Card Nav Top Bar: Hamburger Left · Centered Brand · Download CTA Right */}
        <div className="cardnav-topbar">
          <button
            type="button"
            className={`cardnav-hamburger ${isOpen ? 'is-open' : ''}`}
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <span className="cardnav-hamburger-line" />
            <span className="cardnav-hamburger-line" />
          </button>

          <a
            href="#top"
            onClick={() => setIsOpen(false)}
            className="cardnav-brand-center"
          >
            <KloakLogo size={24} withGlow />
            <span>Kloak</span>
          </a>

          <SpecularButton
            href="#downloads"
            onClick={() => setIsOpen(false)}
            variant="primary"
            size="sm"
            style={{
              borderRadius: '10px',
              padding: '8px 16px',
              fontSize: '13.5px',
              height: '40px',
            }}
          >
            <span>Download</span>
          </SpecularButton>
        </div>

        {/* Expandable 3-Card Drawer */}
        <div className={`cardnav-drawer ${isOpen ? 'is-open' : ''}`}>
          <div className="cardnav-drawer-inner">
            <div ref={cardsContainerRef} className="cardnav-cards-grid">
              {CARD_NAV_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="cardnav-card"
                  style={{
                    backgroundColor: group.bg,
                    borderColor: group.borderColor,
                  }}
                >
                  <div
                    style={{
                      fontSize: '18.5px',
                      fontWeight: 550,
                      letterSpacing: '-0.02em',
                      color: '#ffffff',
                    }}
                  >
                    {group.label}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '22px' }}>
                    {group.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target={link.external ? '_blank' : undefined}
                        rel={link.external ? 'noopener noreferrer' : undefined}
                        onClick={() => setIsOpen(false)}
                        className="cardnav-card-link"
                      >
                        <ArrowUpRight size={14} style={{ flexShrink: 0, opacity: 0.9 }} />
                        <span>{link.label}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
