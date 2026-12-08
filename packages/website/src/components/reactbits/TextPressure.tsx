import React, { useEffect, useMemo, useRef } from 'react';

interface TextPressureProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  baseWeight?: number;
  maxWeight?: number;
  baseWidth?: number;
  maxWidth?: number;
  radius?: number;
}

/**
 * React Bits TextPressure for slogans & taglines: dynamically compresses and expands
 * Roboto Flex width (`wdth`) and stroke weight (`wght`) under pointer pressure.
 */
export const TextPressure: React.FC<TextPressureProps> = ({
  text,
  className = '',
  style,
  baseWeight = 420,
  maxWeight = 820,
  baseWidth = 96,
  maxWidth = 136,
  radius = 120,
}) => {
  const rootRef = useRef<HTMLSpanElement>(null);
  const glyphRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointer = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  const words = useMemo(() => text.split(' '), [text]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let rafId = 0;

    const applyPressure = () => {
      rafId = 0;
      const rootEl = rootRef.current;
      if (!rootEl) return;
      const rootRect = rootEl.getBoundingClientRect();
      const { x, y, active } = pointer.current;

      const isNear =
        active &&
        x >= rootRect.left - radius &&
        x <= rootRect.right + radius &&
        y >= rootRect.top - radius &&
        y <= rootRect.bottom + radius;

      for (let i = 0; i < glyphRefs.current.length; i += 1) {
        const el = glyphRefs.current[i];
        if (!el) continue;

        if (!isNear) {
          el.style.fontVariationSettings = `'wght' ${baseWeight}, 'wdth' ${baseWidth}, 'opsz' 18`;
          el.style.color = '';
          continue;
        }

        const r = el.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const dist = Math.hypot(x - cx, y - cy);

        if (dist >= radius) {
          el.style.fontVariationSettings = `'wght' ${baseWeight}, 'wdth' ${baseWidth}, 'opsz' 18`;
          el.style.color = '';
        } else {
          const factor = Math.max(0, 1 - dist / radius);
          const eased = factor * factor * (3 - 2 * factor);
          const wght = Math.round(baseWeight + (maxWeight - baseWeight) * eased);
          const wdth = Math.round(baseWidth + (maxWidth - baseWidth) * eased);
          const opsz = Math.round(18 + 38 * eased);
          el.style.fontVariationSettings = `'wght' ${wght}, 'wdth' ${wdth}, 'opsz' ${opsz}`;
          el.style.color = eased > 0.35 ? '#ffffff' : '';
        }
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyPressure);
    };

    const onMove = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY, active: true };
      schedule();
    };

    const onLeave = () => {
      pointer.current.active = false;
      schedule();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerout', onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerout', onLeave);
    };
  }, [baseWeight, baseWidth, maxWeight, maxWidth, radius]);

  let idx = 0;

  return (
    <span
      ref={rootRef}
      className={`font-pressure ${className}`}
      style={{
        display: 'inline',
        fontVariationSettings: `'wght' ${baseWeight}, 'wdth' ${baseWidth}, 'opsz' 18`,
        ...style,
      }}
      aria-label={text}
    >
      {words.map((word, wIdx) => (
        <span
          key={`${word}-${wIdx}`}
          aria-hidden="true"
          style={{ display: 'inline-block', whiteSpace: 'nowrap' }}
        >
          {word.split('').map((ch) => {
            const gIdx = idx;
            idx += 1;
            return (
              <span
                key={gIdx}
                ref={(el) => {
                  glyphRefs.current[gIdx] = el;
                }}
                style={{
                  display: 'inline-block',
                  fontVariationSettings: `'wght' ${baseWeight}, 'wdth' ${baseWidth}, 'opsz' 18`,
                  transition: 'color 0.16s ease',
                  willChange: 'font-variation-settings',
                }}
              >
                {ch}
              </span>
            );
          })}
          {wIdx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
};
