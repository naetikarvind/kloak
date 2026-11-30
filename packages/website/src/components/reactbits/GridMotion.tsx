import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface GridTile {
  src: string;
  label: string;
  accent: string;
}

const KLOAK_TILES: GridTile[] = [
  { src: 'screenshots/screenshot-2-vault.png', label: 'macOS Vault', accent: 'rgba(124, 92, 255, 0.35)' },
  { src: 'screenshots/screenshot-1-autofill.png', label: 'Browser Autofill', accent: 'rgba(16, 185, 129, 0.35)' },
  { src: 'screenshots/hero-suite.png', label: 'Kloak Suite', accent: 'rgba(59, 130, 246, 0.35)' },
  { src: 'screenshots/screenshot-3-generator.png', label: 'Cipher Generator', accent: 'rgba(124, 92, 255, 0.35)' },
  { src: 'screenshots/screenshot-4-aliases.png', label: 'Email Aliases', accent: 'rgba(34, 211, 238, 0.35)' },
  { src: 'screenshots/screenshot-5-ai-security.png', label: 'Security Audit', accent: 'rgba(16, 185, 129, 0.35)' },
  { src: 'screenshots/raycast-search.png', label: 'Raycast Search', accent: 'rgba(59, 130, 246, 0.35)' },
  { src: 'screenshots/raycast-generator.png', label: 'Raycast Generator', accent: 'rgba(124, 92, 255, 0.35)' },
];

export const GridMotion: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spotlightVeilRef = useRef<HTMLDivElement>(null);
  const mouseXRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth / 2 : 600);
  const targetRevealRef = useRef<{ x: number; y: number; active: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.55 : 640,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.38 : 320,
    active: 0,
  });
  const currentRevealRef = useRef<{ x: number; y: number; active: number }>({
    x: targetRevealRef.current.x,
    y: targetRevealRef.current.y,
    active: 0,
  });

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (reducedMotion) return;

    const maxMoveAmount = 260;

    const updateMotion = () => {
      // Smooth GSAP row drift alternating direction per row (React Bits GridMotion)
      rowRefs.current.forEach((row, index) => {
        if (!row) return;
        const direction = index % 2 === 0 ? 1 : -1;
        const normalizedX = mouseXRef.current / Math.max(window.innerWidth, 1);
        const moveAmount = (normalizedX * maxMoveAmount - maxMoveAmount / 2) * direction;

        gsap.to(row, {
          x: moveAmount,
          duration: 0.8 + index * 0.18,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });

      // Lerp radial spotlight veil opening cleanly around pointer
      const veil = spotlightVeilRef.current;
      if (veil && finePointer) {
        const cur = currentRevealRef.current;
        const tgt = targetRevealRef.current;
        cur.x += (tgt.x - cur.x) * 0.14;
        cur.y += (tgt.y - cur.y) * 0.14;
        cur.active += (tgt.active - cur.active) * 0.12;

        veil.style.setProperty('--gm-x', `${Math.round(cur.x)}px`);
        veil.style.setProperty('--gm-y', `${Math.round(cur.y)}px`);
        veil.style.setProperty('--gm-active', cur.active.toFixed(3));
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      mouseXRef.current = e.clientX;
      targetRevealRef.current.x = e.clientX;
      targetRevealRef.current.y = e.clientY;
      targetRevealRef.current.active = 1;
    };

    const handleMouseLeave = () => {
      targetRevealRef.current.active = 0;
    };

    gsap.ticker.add(updateMotion);
    if (finePointer) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    }

    return () => {
      gsap.ticker.remove(updateMotion);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="kloak-grid-motion-wrap"
    >
      <div className="kloak-grid-motion-stage">
        {[0, 1, 2, 3].map((rowIdx) => (
          <div
            key={rowIdx}
            ref={(el) => {
              rowRefs.current[rowIdx] = el;
            }}
            className="kloak-grid-motion-row"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((colIdx) => {
              const tile = KLOAK_TILES[(rowIdx * 5 + colIdx) % KLOAK_TILES.length];
              return (
                <div
                  key={`${rowIdx}-${colIdx}`}
                  className="kloak-grid-motion-tile"
                  style={{ '--tile-accent': tile.accent } as React.CSSProperties}
                >
                  <img
                    src={`./${tile.src}`}
                    alt=""
                    loading={rowIdx < 2 ? 'eager' : 'lazy'}
                    className="kloak-grid-motion-img"
                  />
                  <span className="kloak-grid-motion-badge font-mono">
                    {tile.label}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Obsidian radial spotlight veil: dims grid softly outside pointer radius, reveals tiles on hover */}
      <div
        ref={spotlightVeilRef}
        className="kloak-grid-motion-veil"
      />
    </div>
  );
};
