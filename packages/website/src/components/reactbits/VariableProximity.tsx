import React, { useEffect, useMemo, useRef } from 'react';

interface VariableProximityProps {
  label: string;
  className?: string;
  style?: React.CSSProperties;
  containerRef?: React.RefObject<HTMLElement | null>;
  fromWeight?: number;
  toWeight?: number;
  fromOpsz?: number;
  toOpsz?: number;
  radius?: number;
  falloff?: 'linear' | 'exponential' | 'gaussian';
  accentWords?: string[];
  accentColor?: string;
}

/**
 * React Bits VariableProximity: interpolates per-glyph Roboto Flex variable axes
 * (`wght` & `opsz`) smoothly as the cursor approaches any word in a title.
 */
export const VariableProximity: React.FC<VariableProximityProps> = ({
  label,
  className = '',
  style,
  containerRef,
  fromWeight = 560,
  toWeight = 900,
  fromOpsz = 24,
  toOpsz = 96,
  radius = 135,
  falloff = 'gaussian',
  accentWords = [],
  accentColor = '#a78bfa',
}) => {
  const rootRef = useRef<HTMLSpanElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const mousePos = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  const accentSet = useMemo(
    () =>
      new Set(
        accentWords.map((w) => w.replace(/[.,!?:;'"]/g, '').toLowerCase()),
      ),
    [accentWords],
  );

  const words = useMemo(() => label.split(' '), [label]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let rafId = 0;

    const calculateFalloff = (distance: number): number => {
      const norm = Math.min(Math.max(1 - distance / radius, 0), 1);
      switch (falloff) {
        case 'exponential':
          return norm * norm;
        case 'gaussian':
          return Math.exp(-((distance / (radius / 2)) ** 2) / 2);
        case 'linear':
        default:
          return norm;
      }
    };

    const updateLetters = () => {
      rafId = 0;
      const letters = letterRefs.current;
      const rootEl = rootRef.current;
      if (!rootEl) return;

      // Skip expensive DOM reads when pointer is far away from this heading
      const rootRect = rootEl.getBoundingClientRect();
      const { x, y, active } = mousePos.current;
      const nearRoot =
        active &&
        x >= rootRect.left - radius &&
        x <= rootRect.right + radius &&
        y >= rootRect.top - radius &&
        y <= rootRect.bottom + radius;

      for (let i = 0; i < letters.length; i += 1) {
        const letter = letters[i];
        if (!letter) continue;

        if (!nearRoot) {
          letter.style.fontVariationSettings = `'wght' ${fromWeight}, 'opsz' ${fromOpsz}`;
          letter.style.transform = '';
          continue;
        }

        const rect = letter.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const distance = Math.hypot(x - cx, y - cy);

        if (distance >= radius) {
          letter.style.fontVariationSettings = `'wght' ${fromWeight}, 'opsz' ${fromOpsz}`;
          letter.style.transform = '';
        } else {
          const factor = calculateFalloff(distance);
          const weight = Math.round(fromWeight + (toWeight - fromWeight) * factor);
          const opsz = Math.round(fromOpsz + (toOpsz - fromOpsz) * factor);
          letter.style.fontVariationSettings = `'wght' ${weight}, 'opsz' ${opsz}`;
          letter.style.transform = `translate3d(0, ${(-factor * 1.8).toFixed(2)}px, 0)`;
        }
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateLetters);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY, active: true };
      scheduleUpdate();
    };

    const onPointerLeave = () => {
      mousePos.current.active = false;
      scheduleUpdate();
    };

    const target: EventTarget = containerRef?.current ?? window;
    target.addEventListener('pointermove', onPointerMove as EventListener, {
      passive: true,
    });
    if (containerRef?.current) {
      containerRef.current.addEventListener('pointerleave', onPointerLeave);
    } else {
      window.addEventListener('pointerout', onPointerLeave);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      target.removeEventListener('pointermove', onPointerMove as EventListener);
      if (containerRef?.current) {
        containerRef.current.removeEventListener('pointerleave', onPointerLeave);
      } else {
        window.removeEventListener('pointerout', onPointerLeave);
      }
    };
  }, [containerRef, falloff, fromOpsz, fromWeight, radius, toOpsz, toWeight]);

  let glyphIndex = 0;

  return (
    <span
      ref={rootRef}
      className={`font-variable ${className}`}
      style={{
        display: 'inline',
        fontVariationSettings: `'wght' ${fromWeight}, 'opsz' ${fromOpsz}`,
        ...style,
      }}
      aria-label={label}
    >
      {words.map((word, wIdx) => {
        const normalized = word.replace(/[.,!?:;'"]/g, '').toLowerCase();
        const isAccent = accentSet.has(normalized);
        return (
          <span
            key={`${word}-${wIdx}`}
            aria-hidden="true"
            style={{
              display: 'inline-block',
              whiteSpace: 'nowrap',
              color: isAccent ? accentColor : undefined,
            }}
          >
            {word.split('').map((char) => {
              const currentIdx = glyphIndex;
              glyphIndex += 1;
              return (
                <span
                  key={currentIdx}
                  ref={(el) => {
                    letterRefs.current[currentIdx] = el;
                  }}
                  style={{
                    display: 'inline-block',
                    fontVariationSettings: `'wght' ${fromWeight}, 'opsz' ${fromOpsz}`,
                    transition: 'transform 0.14s ease-out',
                    willChange: 'font-variation-settings, transform',
                  }}
                >
                  {char}
                </span>
              );
            })}
            {wIdx < words.length - 1 ? '\u00A0' : ''}
          </span>
        );
      })}
    </span>
  );
};
