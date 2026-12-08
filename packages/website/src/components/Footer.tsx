import React from 'react';
import { KloakLogo } from './KloakLogo';
import { GitHubIcon } from './BrandIcons';
import { ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer
      style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        background: 'rgba(4, 6, 12, 0.92)',
        padding: '56px 0 40px',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '34px',
            marginBottom: '42px',
          }}
        >
          {/* Brand */}
          <div style={{ maxWidth: '300px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <KloakLogo size={28} withGlow={true} />
              <span style={{ fontWeight: 800, fontSize: '18px', color: '#ffffff', letterSpacing: '-0.02em' }}>
                Kloak
              </span>
              <span
                className="font-mono"
                style={{
                  fontSize: '10px',
                  padding: '2px 7px',
                  borderRadius: '9999px',
                  background: 'rgba(124, 92, 255, 0.16)',
                  border: '1px solid rgba(124, 92, 255, 0.34)',
                  color: '#c4b5fd',
                }}
              >
                v1.2.1
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', lineHeight: 1.6, marginBottom: '16px' }}>
              Zero-knowledge macOS password manager &amp; standalone background daemon bridged natively over UNIX domain sockets to Chromium.
            </p>
            <a
              href="https://github.com/naetikarvind/kloak"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#e2e8f0',
                textDecoration: 'none',
                padding: '7px 12px',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              <GitHubIcon size={14} />
              <span>naetikarvind/kloak</span>
            </a>
          </div>

          {/* Explore */}
          <div>
            <div style={{ fontWeight: 700, fontSize: '13px', color: '#ffffff', marginBottom: '14px', letterSpacing: '0.02em' }}>
              Platform
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13.5px' }}>
              <li><a href="#macos-app" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>macOS Desktop App</a></li>
              <li><a href="#browser-extension" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Browser Extension</a></li>
              <li><a href="#architecture" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Architecture</a></li>
              <li><a href="#generator" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>CSPRNG Generator</a></li>
              <li><a href="#compare" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Competitor Matrix</a></li>
              <li><a href="#downloads" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Downloads</a></li>
            </ul>
          </div>

          {/* Releases */}
          <div>
            <div style={{ fontWeight: 700, fontSize: '13px', color: '#ffffff', marginBottom: '14px', letterSpacing: '0.02em' }}>
              Releases &amp; Clients
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13.5px' }}>
              <li>
                <a href="https://github.com/naetikarvind/kloak/releases/latest/download/Kloak-macOS.dmg" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
                  macOS App (v1.2.1 .dmg)
                </a>
              </li>
              <li>
                <a
                  href="https://chrome.google.com/webstore/detail/kloak-password-manager/hajgkgmajepndkhjhcgjenjnfojlphod"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
                >
                  Chrome Web Store
                </a>
              </li>
              <li>
                <a href="https://github.com/naetikarvind/kloak/releases/latest/download/kloak-browser-extension-v1.2.1.zip" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
                  Extension Manual (.zip)
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/naetikarvind/kloak/releases/tag/v1.2.1"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
                >
                  Release Notes (v1.2.1)
                </a>
              </li>
            </ul>
          </div>

          {/* Security & Privacy */}
          <div>
            <div style={{ fontWeight: 700, fontSize: '13px', color: '#ffffff', marginBottom: '14px', letterSpacing: '0.02em' }}>
              Security &amp; Legal
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13.5px' }}>
              <li>
                <a href="privacy.html" style={{ color: '#34d399', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                  <ShieldCheck size={14} />
                  Privacy Policy
                </a>
              </li>
              <li><a href="#privacy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Data Handling Disclosures</a></li>
              <li><a href="#architecture" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>AES-256 Cryptography</a></li>
              <li>
                <a
                  href="https://github.com/naetikarvind/kloak/blob/main/LICENSE"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
                >
                  MIT License
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            paddingTop: '22px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '13px',
            color: 'var(--text-dim)',
          }}
        >
          <div>© 2026 Kloak Password Manager. 100% Local-First &amp; Zero-Knowledge.</div>
          <div>Crafted for absolute privacy &amp; developer sovereignty.</div>
        </div>
      </div>
    </footer>
  );
};
