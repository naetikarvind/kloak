import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface GridTile {
  src: string;
}

const KLOAK_TILES: GridTile[] = [
  { src: 'screenshots/macos-vault-main.png' },
  { src: 'screenshots/ext-inpage-autofill.png' },
  { src: 'screenshots/macos-quick-autofill.png' },
  { src: 'screenshots/ext-popup-vault.png' },
  { src: 'screenshots/macos-password-health.png' },
  { src: 'screenshots/ext-popup-generator.png' },
  { src: 'screenshots/macos-session-watch.png' },
  { src: 'screenshots/ext-sidepanel-session.png' },
];

export const GridMotion: React.FC = () => {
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

    const maxMoveAmount = 220;

    const updateMotion = () => {
      rowRefs.current.forEach((row, index) => {
        if (!row) return;
        const direction = index % 2 === 0 ? 1 : -1;
        const normalizedX = mouseXRef.current / Math.max(window.innerWidth, 1);
        const moveAmount = (normalizedX * maxMoveAmount - maxMoveAmount / 2) * direction;

        gsap.to(row, {
          x: moveAmount,
          duration: 0.9 + index * 0.2,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });

      const veil = spotlightVeilRef.current;
      if (veil && finePointer) {
        const cur = currentRevealRef.current;
        const tgt = targetRevealRef.current;
        cur.x += (targetX(tgt) - cur.x) * 0.12;
        cur.y += (tgt.y - cur.y) * 0.12;
        cur.active += (tgt.active - cur.active) * 0.1;

        veil.style.setProperty('--gm-x', `${Math.round(cur.x)}px`);
        veil.style.setProperty('--gm-y', `${Math.round(cur.y)}px`);
        veil.style.setProperty('--gm-active', cur.active.toFixed(3));
      }
    };

    function targetX(t: { x: number }) {
      return t.x;
    }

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
    <div aria-hidden="true" className="kloak-grid-motion-wrap">
      <div className="kloak-grid-motion-stage">
        {[0, 1, 2].map((rowIdx) => (
          <div
            key={rowIdx}
            ref={(el) => {
              rowRefs.current[rowIdx] = el;
            }}
            className="kloak-grid-motion-row"
          >
            {[0, 1, 2, 3].map((colIdx) => {
              const tile = KLOAK_TILES[(rowIdx * 3 + colIdx) % KLOAK_TILES.length];
              return (
                <div key={`${rowIdx}-${colIdx}`} className="kloak-grid-motion-tile">
                  <img
                    src={`./${tile.src}`}
                    alt=""
                    loading={rowIdx < 2 ? 'eager' : 'lazy'}
                    className="kloak-grid-motion-img"
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div ref={spotlightVeilRef} className="kloak-grid-motion-veil" />
    </div>
  );
};
