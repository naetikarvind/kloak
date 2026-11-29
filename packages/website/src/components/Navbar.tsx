import React, { useState, useEffect } from 'react';
import { KloakLogo } from './KloakLogo';
import { ChromeIcon, GitHubIcon } from './BrandIcons';
import { Download, ArrowUpRight, Shield } from 'lucide-react';

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#architecture', label: 'Architecture' },
  { href: '#generator', label: 'Generator' },
  { href: '#compare', label: 'Compare' },
  { href: '#downloads', label: 'Downloads' },
];

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 60,
        padding: scrolled ? '10px 18px' : '16px 20px',
        pointerEvents: 'none',
        transition: 'padding 0.3s var(--ease-spring)',
      }}
    >
      <header
        className="glass-nav-surface"
        style={{
          maxWidth: '1180px',
          margin: '0 auto',
          pointerEvents: 'auto',
          borderRadius: mobileMenuOpen ? '24px' : '9999px',
          padding: '0 10px 0 18px',
          background: scrolled ? 'rgba(8, 11, 20, 0.88)' : 'rgba(11, 15, 27, 0.68)',
          transition: 'background 0.25s ease, border-radius 0.25s ease, box-shadow 0.25s ease',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            height: '58px',
          }}
        >
          {/* Brand Logo */}
          <a
            href="#"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              textDecoration: 'none',
              color: 'var(--text-main)',
              flexShrink: 0,
            }}
          >
            <KloakLogo size={32} withGlow={true} />
            <span
              style={{
                fontWeight: 800,
                fontSize: '18.5px',
                letterSpacing: '-0.03em',
                color: '#ffffff',
              }}
            >
              Kloak
            </span>
            <span
              className="font-mono hide-mobile"
              style={{
                fontSize: '10.5px',
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: '9999px',
                background: 'rgba(109, 74, 255, 0.16)',
                border: '1px solid rgba(109, 74, 255, 0.32)',
                color: '#c4b5fd',
              }}
            >
              v1.2.1
            </span>
          </a>

          {/* Center Nav Links */}
          <nav
            className="desktop-nav"
            aria-label="Primary Navigation"
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '2px',
              padding: '4px',
              borderRadius: '9999px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="island-nav-link">
                {link.label}
              </a>
            ))}
            <a href="privacy.html" className="island-nav-link island-nav-privacy">
              Privacy
            </a>
          </nav>

          {/* Action Buttons */}
          <div
            className="desktop-actions"
            style={{
              display: 'none',
              alignItems: 'center',
              gap: '8px',
              flexShrink: 0,
            }}
          >
            <a
              href="https://github.com/naetikarvind/kloak"
              target="_blank"
              rel="noopener noreferrer"
              className="navbar-pill navbar-pill-ghost"
              title="Open Source on GitHub"
              aria-label="Kloak on GitHub"
            >
              <GitHubIcon size={15} />
              <span>GitHub</span>
            </a>

            <a
              href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
              target="_blank"
              rel="noopener noreferrer"
              className="navbar-pill navbar-pill-chrome"
            >
              <ChromeIcon size={14} />
              <span>Extension</span>
            </a>

            <a
              href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
              className="navbar-pill navbar-pill-primary"
            >
              <Download size={14} />
              <span>Download</span>
              <span className="nav-pill-circle">
                <ArrowUpRight size={13} />
              </span>
            </a>
          </div>

          {/* Mobile Hamburger Morph Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`mobile-toggle ${mobileMenuOpen ? 'is-open' : ''}`}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '38px',
              height: '38px',
              borderRadius: '9999px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <span className="hamburger-lines" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            style={{
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '16px 8px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href="privacy.html"
              className="mobile-link"
              style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px' }}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Shield size={14} />
              <span>Privacy Policy</span>
            </a>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                paddingTop: '10px',
                marginTop: '4px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <a
                href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg"
                className="navbar-pill navbar-pill-primary"
                style={{ width: '100%', height: '42px', justifyContent: 'space-between', padding: '0 10px 0 16px' }}
              >
                <span>Download macOS (.dmg)</span>
                <span className="nav-pill-circle">
                  <Download size={13} />
                </span>
              </a>
              <a
                href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
                target="_blank"
                rel="noopener noreferrer"
                className="navbar-pill navbar-pill-chrome"
                style={{ width: '100%', height: '42px', justifyContent: 'center' }}
              >
                <ChromeIcon size={15} />
                <span>Install Chrome Extension</span>
              </a>
            </div>
          </div>
        )}
      </header>

      <style>{`
        .island-nav-link {
          color: var(--text-muted);
          text-decoration: none;
          font-size: 13px;
          font-weight: 550;
          padding: 6px 12px;
          border-radius: 9999px;
          white-space: nowrap;
          transition: color 0.2s ease, background 0.2s ease;
        }
        .island-nav-link:hover {
          color: #ffffff;
          background: rgba(255, 255, 255, 0.07);
        }
        .island-nav-privacy {
          color: #34d399;
        }
        .island-nav-privacy:hover {
          color: #a7f3d0;
          background: rgba(16, 185, 129, 0.14);
        }
        .mobile-link {
          color: var(--text-main);
          text-decoration: none;
          font-size: 14.5px;
          font-weight: 600;
          padding: 7px 8px;
          border-radius: 10px;
          transition: background 0.16s ease;
        }
        .mobile-link:hover {
          background: rgba(255, 255, 255, 0.05);
        }
        .navbar-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          height: 36px;
          padding: 0 12px;
          border-radius: 9999px;
          font-size: 12.5px;
          font-weight: 650;
          text-decoration: none;
          white-space: nowrap;
          transition: transform 0.28s var(--ease-spring), background 0.2s ease, border-color 0.2s ease, box-shadow 0.28s ease;
        }
        .navbar-pill-ghost {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.09);
          color: var(--text-main);
        }
        .navbar-pill-ghost:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.2);
          transform: translateY(-1px);
        }
        .navbar-pill-chrome {
          background: rgba(16, 185, 129, 0.14);
          border: 1px solid rgba(16, 185, 129, 0.3);
          color: #6ee7b7;
        }
        .navbar-pill-chrome:hover {
          background: rgba(16, 185, 129, 0.24);
          border-color: rgba(16, 185, 129, 0.5);
          color: #ffffff;
          transform: translateY(-1px);
        }
        .navbar-pill-primary {
          padding: 0 5px 0 14px;
          background: linear-gradient(135deg, #7c5cff 0%, #3b82f6 100%);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #ffffff;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 6px 18px rgba(109, 74, 255, 0.38);
        }
        .navbar-pill-primary:hover {
          transform: translateY(-1px);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 10px 24px rgba(109, 74, 255, 0.55);
        }
        .nav-pill-circle {
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.2);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.28s var(--ease-spring);
        }
        .navbar-pill-primary:hover .nav-pill-circle {
          transform: translate3d(1px, -1px, 0) scale(1.06);
        }
        .hamburger-lines {
          position: relative;
          width: 16px;
          height: 10px;
          display: block;
        }
        .hamburger-lines span {
          position: absolute;
          left: 0;
          width: 16px;
          height: 1.75px;
          background: #f8fafc;
          border-radius: 2px;
          transition: transform 0.26s var(--ease-spring), top 0.26s var(--ease-spring);
        }
        .hamburger-lines span:first-child { top: 1px; }
        .hamburger-lines span:last-child { top: 7px; }
        .mobile-toggle.is-open .hamburger-lines span:first-child {
          top: 4px;
          transform: rotate(45deg);
        }
        .mobile-toggle.is-open .hamburger-lines span:last-child {
          top: 4px;
          transform: rotate(-45deg);
        }

        @media (min-width: 1040px) {
          .desktop-nav { display: flex !important; }
          .desktop-actions { display: flex !important; }
          .mobile-toggle { display: none !important; }
        }
        @media (min-width: 768px) and (max-width: 1039px) {
          .desktop-actions { display: flex !important; }
          .mobile-toggle { display: flex !important; }
        }
      `}</style>
    </div>
  );
};
