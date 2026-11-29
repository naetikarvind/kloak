import React, { useEffect, useRef, useState } from 'react';

export interface BlurTextProps {
  text: string;
  delayStep?: number;
  className?: string;
  style?: React.CSSProperties;
  immediate?: boolean;
}

export const BlurText: React.FC<BlurTextProps> = ({
  text,
  delayStep = 45,
  className = '',
  style,
  immediate = false,
}) => {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (immediate) return true;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (visible) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const words = text.split(' ');

  return (
    <span ref={containerRef} className={className} style={{ display: 'inline-block', ...style }}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          style={{
            display: 'inline-block',
            marginRight: index === words.length - 1 ? 0 : '0.26em',
            opacity: visible ? 1 : 0,
            filter: visible ? 'blur(0px)' : 'blur(10px)',
            transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
            transition: `opacity 0.65s cubic-bezier(0.32, 0.72, 0, 1) ${index * delayStep}ms, transform 0.65s cubic-bezier(0.32, 0.72, 0, 1) ${index * delayStep}ms, filter 0.65s cubic-bezier(0.32, 0.72, 0, 1) ${index * delayStep}ms`,
            willChange: visible ? 'auto' : 'transform, opacity, filter',
          }}
        >
          {word}
        </span>
      ))}
    </span>
  );
};
