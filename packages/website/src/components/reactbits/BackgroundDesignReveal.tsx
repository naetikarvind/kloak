import React, { useEffect, useRef } from 'react';

interface UIFrame {
  id: string;
  src: string;
  label: string;
  style: React.CSSProperties;
}

const DESIGN_FRAMES: UIFrame[] = [
  {
    id: 'macos-vault',
    src: './screenshots/screenshot-2-vault.png',
    label: 'macOS Native Vault',
    style: {
      top: '7%',
      left: '2%',
      width: 'clamp(280px, 31vw, 460px)',
      transform: 'rotate(-4deg)',
    },
  },
  {
    id: 'autofill-pill',
    src: './screenshots/screenshot-1-autofill.png',
    label: 'Browser Autofill Overlay',
    style: {
      top: '10%',
      right: '3%',
      width: 'clamp(260px, 28vw, 420px)',
      transform: 'rotate(3.5deg)',
    },
  },
  {
    id: 'hero-suite',
    src: './screenshots/hero-suite.png',
    label: 'Kloak Multi-Surface Architecture',
    style: {
      top: '44%',
      left: '5%',
      width: 'clamp(280px, 30vw, 440px)',
      transform: 'rotate(2.5deg)',
    },
  },
  {
    id: 'generator-ui',
    src: './screenshots/screenshot-3-generator.png',
    label: 'Extension Generator & Cipher',
    style: {
      bottom: '8%',
      right: '4%',
      width: 'clamp(270px, 29vw, 430px)',
      transform: 'rotate(-3deg)',
    },
  },
  {
    id: 'ai-security',
    src: './screenshots/screenshot-5-ai-security.png',
    label: 'macOS Security Health Audit',
    style: {
      bottom: '6%',
      left: '28%',
      width: 'clamp(260px, 27vw, 400px)',
      transform: 'rotate(1.5deg)',
    },
  },
];

export const BackgroundDesignReveal: React.FC<{ basePath?: string }> = ({ basePath = './' }) => {
  const revealLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = revealLayerRef.current;
    if (!layer) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (reducedMotion || !finePointer) return;

    let targetX = window.innerWidth * 0.52;
    let targetY = window.innerHeight * 0.36;
    let currentX = targetX;
    let currentY = targetY;
    let currentOpacity = 0;
    let targetOpacity = 0;
    let rafId = 0;

    const updateFrame = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      currentOpacity += (targetOpacity - currentOpacity) * 0.12;

      layer.style.setProperty('--reveal-x', `${Math.round(currentX)}px`);
      layer.style.setProperty('--reveal-y', `${Math.round(currentY)}px`);
      layer.style.opacity = currentOpacity.toFixed(3);

      const settled =
        Math.abs(targetX - currentX) < 0.4 &&
        Math.abs(targetY - currentY) < 0.4 &&
        Math.abs(targetOpacity - currentOpacity) < 0.01;

      if (!settled) {
        rafId = requestAnimationFrame(updateFrame);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateFrame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      targetOpacity = 1;
      schedule();
    };

    const onPointerLeave = () => {
      targetOpacity = 0;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  const renderFrames = (revealed: boolean) =>
    DESIGN_FRAMES.map((frame) => {
      const normalizedSrc = basePath === './' ? frame.src : `${basePath}${frame.src.replace(/^\.\//, '')}`;
      return (
        <div
          key={`${frame.id}-${revealed ? 'lit' : 'ghost'}`}
          style={{
            position: 'absolute',
            ...frame.style,
            borderRadius: '18px',
            overflow: 'hidden',
            border: revealed
              ? '1px solid rgba(124, 92, 255, 0.38)'
              : '1px solid rgba(255, 255, 255, 0.06)',
            background: '#070a13',
            boxShadow: revealed
              ? '0 22px 54px -12px rgba(0, 0, 0, 0.85), 0 0 32px -6px rgba(109, 74, 255, 0.25)'
              : 'none',
          }}
        >
          <img
            src={normalizedSrc}
            alt=""
            loading="lazy"
            style={{
              width: '100%',
              display: 'block',
              opacity: revealed ? 0.56 : 0.045,
              filter: revealed ? 'saturate(1.05) contrast(1.04)' : 'grayscale(1) contrast(1.1)',
            }}
          />
          {revealed && (
            <div
              className="font-mono"
              style={{
                position: 'absolute',
                left: '12px',
                bottom: '10px',
                padding: '3px 9px',
                borderRadius: '9999px',
                background: 'rgba(5, 7, 13, 0.84)',
                border: '1px solid rgba(124, 92, 255, 0.35)',
                fontSize: '10px',
                color: '#c4b5fd',
                letterSpacing: '0.03em',
              }}
            >
              {frame.label}
            </div>
          )}
        </div>
      );
    });

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 1,
        overflow: 'hidden',
      }}
    >
      {/* Subtle ghost architectural layer always present */}
      <div style={{ position: 'absolute', inset: 0 }}>
        {renderFrames(false)}
      </div>

      {/* Cursor-tracked radial reveal layer illuminated on hover */}
      <div
        ref={revealLayerRef}
        className="kloak-bg-reveal-layer"
        style={
          {
            position: 'absolute',
            inset: 0,
            opacity: 0,
            '--reveal-x': '50vw',
            '--reveal-y': '35vh',
          } as React.CSSProperties
        }
      >
        {renderFrames(true)}
      </div>
    </div>
  );
};
