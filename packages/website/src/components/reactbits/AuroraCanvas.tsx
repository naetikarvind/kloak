import React, { useEffect, useRef } from 'react';

interface AuroraCanvasProps {
  className?: string;
}

export const AuroraCanvas: React.FC<AuroraCanvasProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let time = 0;
    let pointerX = 0.5;
    let pointerY = 0.28;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = Math.min(window.innerHeight * 1.15, 1100);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const ribbons = [
        {
          cx: width * (0.24 + (pointerX - 0.5) * 0.08) + Math.sin(time * 0.45) * 90,
          cy: height * (0.22 + (pointerY - 0.3) * 0.06) + Math.cos(time * 0.35) * 45,
          r: Math.max(width, 900) * 0.48,
          color: 'rgba(109, 74, 255, 0.16)',
        },
        {
          cx: width * (0.76 - (pointerX - 0.5) * 0.06) + Math.cos(time * 0.38) * 100,
          cy: height * 0.28 + Math.sin(time * 0.42) * 55,
          r: Math.max(width, 900) * 0.42,
          color: 'rgba(59, 130, 246, 0.13)',
        },
        {
          cx: width * 0.52 + Math.sin(time * 0.28) * 120,
          cy: height * 0.56 + Math.cos(time * 0.32) * 60,
          r: Math.max(width, 900) * 0.38,
          color: 'rgba(16, 185, 129, 0.08)',
        },
      ];

      ctx.globalCompositeOperation = 'screen';
      for (const orb of ribbons) {
        const grad = ctx.createRadialGradient(orb.cx, orb.cy, 0, orb.cx, orb.cy, orb.r);
        grad.addColorStop(0, orb.color);
        grad.addColorStop(0.55, orb.color.replace(/[\d.]+\)$/, '0.03)'));
        grad.addColorStop(1, 'rgba(5, 7, 13, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(orb.cx, orb.cy, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const tick = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      time += 0.012;
      drawFrame();
      rafId = requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerX = e.clientX / Math.max(window.innerWidth, 1);
      pointerY = e.clientY / Math.max(window.innerHeight, 1);
    };

    resize();
    drawFrame();

    if (!reducedMotion) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      rafId = requestAnimationFrame(tick);
    }
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.92,
      }}
    />
  );
};
