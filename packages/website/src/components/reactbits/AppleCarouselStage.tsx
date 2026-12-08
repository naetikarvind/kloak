import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';

export interface AppleCarouselSlide {
  id: string;
  label: string;
  badge?: string;
  caption?: string;
  image: string;
  alt?: string;
  anchor?: string;
}

interface AppleCarouselStageProps {
  slides: AppleCarouselSlide[];
  intervalMs?: number;
  accent?: 'purple' | 'emerald';
  onActiveSlideChange?: (slide: AppleCarouselSlide, index: number) => void;
  showCaptionBar?: boolean;
}

/**
 * Apple.com Highlights-inspired interactive media stage:
 * - Centered frosted glass pill with elongated morphing active dot & live progress sweep
 * - Circular frosted Play / Pause button
 * - Auto-advances when visible in viewport, pauses gently on hover or manual pause
 */
export const AppleCarouselStage: React.FC<AppleCarouselStageProps> = ({
  slides,
  intervalMs = 5200,
  accent = 'purple',
  onActiveSlideChange,
  showCaptionBar = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [progress, setProgress] = useState(0);
  const [hoveredDot, setHoveredDot] = useState<number | null>(null);

  const safeIndex = activeIndex % Math.max(slides.length, 1);
  const activeSlide = slides[safeIndex] || slides[0];

  const onSlideChangeRef = useRef(onActiveSlideChange);
  onSlideChangeRef.current = onActiveSlideChange;

  useEffect(() => {
    if (activeSlide) {
      onSlideChangeRef.current?.(activeSlide, safeIndex);
    }
  }, [activeSlide, safeIndex]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setIsPlaying(false);
    }
  }, []);

  // Only advance slides when component is meaningfully visible on screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting && entry.intersectionRatio >= 0.2);
      },
      { threshold: [0, 0.2, 0.5] },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Smooth RAF-driven progress bar + automatic slide advance
  useEffect(() => {
    if (!isPlaying || isHovered || !isInView || slides.length <= 1) {
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = (progress / 100) * intervalMs;

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      elapsed += dt;

      if (elapsed >= intervalMs) {
        elapsed = 0;
        setProgress(0);
        setActiveIndex((prev) => (prev + 1) % slides.length);
        return;
      }

      setProgress(Math.min(100, (elapsed / intervalMs) * 100));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isHovered, isInView, safeIndex, slides.length, intervalMs]);

  const selectSlide = (idx: number) => {
    const nextIdx = ((idx % slides.length) + slides.length) % slides.length;
    setActiveIndex(nextIdx);
    setProgress(0);
  };

  const accentGlow =
    accent === 'emerald'
      ? 'rgba(16, 185, 129, 0.22)'
      : 'rgba(109, 74, 255, 0.24)';

  const accentFill =
    accent === 'emerald'
      ? 'linear-gradient(90deg, #34d399, #22d3ee)'
      : 'linear-gradient(90deg, #a78bfa, #60a5fa)';

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Framed Retina Media Viewport */}
      <div
        className="droppy-media-stage"
        style={{
          boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 34px 90px -24px rgba(0, 0, 0, 0.88), 0 0 80px -28px ${accentGlow}`,
        }}
      >
        <div className="droppy-media-viewport">
          <img
            key={activeSlide.id}
            src={activeSlide.image}
            alt={activeSlide.alt || activeSlide.label}
            className="droppy-media-img kloak-vault-swap"
            loading="lazy"
          />

          {/* Subtle Apple-style edge arrow triggers visible on hover */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous screenshot"
                onClick={() => selectSlide(safeIndex - 1)}
                className="apple-stage-arrow is-prev"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next screenshot"
                onClick={() => selectSlide(safeIndex + 1)}
                className="apple-stage-arrow is-next"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>

        {/* Clean Single-Line Metadata Bar */}
        {showCaptionBar && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '13px 16px 7px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {activeSlide.badge && (
                <span
                  className="font-mono"
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '9999px',
                    background:
                      accent === 'emerald'
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(124, 92, 255, 0.16)',
                    border:
                      accent === 'emerald'
                        ? '1px solid rgba(52, 211, 153, 0.34)'
                        : '1px solid rgba(124, 92, 255, 0.34)',
                    color: accent === 'emerald' ? '#a7f3d0' : '#ddd6fe',
                  }}
                >
                  {activeSlide.badge}
                </span>
              )}
              <span style={{ fontSize: '13.5px', fontWeight: 650, color: '#f8fafc' }}>
                {activeSlide.label}
              </span>
              {activeSlide.caption && (
                <span className="hide-mobile" style={{ fontSize: '13px', color: '#94a3b8' }}>
                  — {activeSlide.caption}
                </span>
              )}
            </div>

            {activeSlide.anchor && (
              <a
                href={activeSlide.anchor}
                style={{
                  fontSize: '12.5px',
                  fontWeight: 650,
                  color: accent === 'emerald' ? '#6ee7b7' : '#a78bfa',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span>Deep Dive</span>
                <ArrowUpRight size={14} />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Apple.com Signature Controls: Frosted Glass Dots Pill + Circular Play/Pause Toggle */}
      {slides.length > 1 && (
        <div className="apple-carousel-controls-wrap">
          <div
            className="apple-dots-pill"
            role="tablist"
            aria-label="Gallery slide selector"
          >
            {slides.map((slide, idx) => {
              const isCurrent = idx === safeIndex;
              const isDotHovered = hoveredDot === idx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`View ${slide.label}`}
                  onClick={() => selectSlide(idx)}
                  onMouseEnter={() => setHoveredDot(idx)}
                  onMouseLeave={() => setHoveredDot(null)}
                  className={`apple-dot-item ${isCurrent ? 'is-active' : ''}`}
                >
                  {/* Floating Apple-style label tooltip above dot */}
                  {(isDotHovered || isCurrent) && (
                    <span
                      className={`apple-dot-tooltip ${
                        isDotHovered ? 'is-visible' : ''
                      }`}
                    >
                      {slide.label}
                    </span>
                  )}

                  {isCurrent && (
                    <span
                      className="apple-dot-progress"
                      style={{
                        width: `${isPlaying ? progress : 100}%`,
                        background: accentFill,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause automatic slide advance' : 'Play automatic slide advance'}
            className="apple-play-toggle"
            title={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
          >
            {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" style={{ marginLeft: '1px' }} />}
          </button>
        </div>
      )}
    </div>
  );
};
