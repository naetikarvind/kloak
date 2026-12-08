import React, { useEffect, useRef } from 'react';

export interface CipherTelemetry {
  ivHex: string;
  cipherPreview: string;
  algo: string;
  blocksGenerated: number;
}

interface GradientAsciiProps {
  className?: string;
  onCipherTelemetry?: (telemetry: CipherTelemetry) => void;
  density?: number;
}

// High-contrast cryptographic ASCII & cipher glyph alphabet
const CIPHER_ALPHABET =
  '0123456789abcdefABCDEF$#@%&*+=?/:;~^[]{}()<>0123456789abcdef';

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function mixGradientColor(t: number, alpha: number): string {
  // Smooth React Bits wave: Violet (#7c5cff) -> Cobalt (#3b82f6) -> Cyan (#22d3ee) -> Emerald (#10b981)
  const clamped = ((t % 1) + 1) % 1;
  let r = 124;
  let g = 92;
  let b = 255;

  if (clamped < 0.33) {
    const k = clamped / 0.33;
    r = Math.round(124 + (59 - 124) * k);
    g = Math.round(92 + (130 - 92) * k);
    b = Math.round(255 + (246 - 255) * k);
  } else if (clamped < 0.66) {
    const k = (clamped - 0.33) / 0.33;
    r = Math.round(59 + (34 - 59) * k);
    g = Math.round(130 + (211 - 130) * k);
    b = Math.round(246 + (238 - 246) * k);
  } else {
    const k = (clamped - 0.66) / 0.34;
    r = Math.round(34 + (16 - 34) * k);
    g = Math.round(211 + (185 - 211) * k);
    b = Math.round(238 + (129 - 238) * k);
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

/**
 * React Bits Gradient ASCII hero backdrop fed live by browser WebCrypto AES-256-GCM
 * ciphertext bytes. Falls back gracefully if SubtleCrypto is unavailable in insecure contexts.
 */
export const GradientAscii: React.FC<GradientAsciiProps> = ({
  className = '',
  onCipherTelemetry,
  density = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const telemetryRef = useRef(onCipherTelemetry);
  telemetryRef.current = onCipherTelemetry;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let cryptoTimerId = 0;
    let destroyed = false;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    const cellW = Math.max(13, Math.round(15 / density));
    const cellH = Math.max(17, Math.round(20 / density));

    // Rolling WebCrypto ciphertext buffer (filled continuously by AES-256-GCM)
    let cipherPool = new Uint8Array(512);
    window.crypto?.getRandomValues?.(cipherPool);
    let blockCounter = 0;
    let aesKey: CryptoKey | null = null;

    // Interactive cursor coordinates in canvas pixel space
    const pointer = { x: -9999, y: -9999, active: false };

    const handleResize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : 760;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / cellW) + 2;
      rows = Math.ceil(height / cellH) + 2;
    };

    const generateRealCipherBlock = async () => {
      if (destroyed) return;
      try {
        const subtle = window.crypto?.subtle;
        if (!subtle) {
          const fallback = new Uint8Array(256);
          window.crypto?.getRandomValues?.(fallback);
          cipherPool = fallback;
          blockCounter += 1;
          telemetryRef.current?.({
            ivHex: toHex(fallback.slice(0, 6)),
            cipherPreview: toHex(fallback.slice(6, 16)),
            algo: 'CSPRNG-256',
            blocksGenerated: blockCounter,
          });
          return;
        }

        if (!aesKey) {
          aesKey = await subtle.generateKey(
            { name: 'AES-GCM', length: 256 },
            false,
            ['encrypt'],
          );
        }

        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const nonceBytes = window.crypto.getRandomValues(new Uint8Array(240));
        const stamp = new TextEncoder().encode(
          `kloak:vault:frame=${blockCounter}:ts=${performance.now().toFixed(2)}:`,
        );
        const plaintext = new Uint8Array(stamp.length + nonceBytes.length);
        plaintext.set(stamp, 0);
        plaintext.set(nonceBytes, stamp.length);

        const encryptedBuf = await subtle.encrypt(
          { name: 'AES-GCM', iv },
          aesKey,
          plaintext,
        );
        const encryptedBytes = new Uint8Array(encryptedBuf);
        if (destroyed) return;

        cipherPool = encryptedBytes;
        blockCounter += 1;

        telemetryRef.current?.({
          ivHex: toHex(iv.slice(0, 6)),
          cipherPreview: toHex(encryptedBytes.slice(0, 10)),
          algo: 'AES-256-GCM',
          blocksGenerated: blockCounter,
        });
      } catch {
        // Fallback to WebCrypto CSPRNG if subtle throws in restricted iframe/http origins
        const buf = new Uint8Array(256);
        window.crypto?.getRandomValues?.(buf);
        cipherPool = buf;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 &&
        pointer.x <= rect.width &&
        pointer.y >= 0 &&
        pointer.y <= rect.height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    handleResize();
    void generateRealCipherBlock();

    if (!prefersReduced) {
      cryptoTimerId = window.setInterval(() => {
        void generateRealCipherBlock();
      }, 340);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);

    let lastDraw = 0;
    const drawFrame = (now: number) => {
      if (destroyed) return;
      rafId = window.requestAnimationFrame(drawFrame);

      // Throttle canvas repaint to ~30fps so DOM animations stay crisp on all GPUs
      if (prefersReduced && lastDraw > 0) return;
      if (now - lastDraw < 34) return;
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);
      ctx.font = `600 12.5px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
      ctx.textBaseline = 'top';

      const time = now * 0.00055;
      const poolLen = cipherPool.length || 1;
      const tickShift = Math.floor(now / 120);

      for (let r = 0; r < rows; r += 1) {
        const y = r * cellH;
        // Fade gracefully near bottom & very top edges
        const verticalNorm = y / Math.max(height, 1);
        const edgeFade =
          verticalNorm < 0.08
            ? verticalNorm / 0.08
            : verticalNorm > 0.72
              ? Math.max(0, 1 - (verticalNorm - 0.72) / 0.28)
              : 1;

        if (edgeFade <= 0.01) continue;

        for (let c = 0; c < cols; c += 1) {
          const x = c * cellW;
          const poolIdx = (r * 37 + c * 17 + tickShift) % poolLen;
          const cipherByte = cipherPool[poolIdx];

          // Preserve gentle center readability while keeping left/right cipher wings vivid
          const dxCenter = (x - width * 0.5) / Math.max(width * 0.48, 1);
          const dyCenter = (y - height * 0.35) / Math.max(height * 0.48, 1);
          const centerDist = Math.sqrt(dxCenter * dxCenter * 0.9 + dyCenter * dyCenter);
          const readabilityDim = Math.min(1.0, 0.42 + centerDist * 0.72);

          // Organic cipher density wave
          const wave =
            Math.sin(c * 0.16 + time * 1.6) * Math.cos(r * 0.22 - time * 1.1);
          const waveNorm = (wave + 1) * 0.5;

          // Cursor energetic spotlight ripple
          let boost = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 190) {
              boost = 1 - dist / 190;
            }
          }

          // Sparse shimmer breathing gaps only on every 7th null byte unless wave peaks
          if (cipherByte % 7 === 0 && boost < 0.12 && waveNorm < 0.32) {
            continue;
          }

          const charIdx =
            (cipherByte +
              Math.floor(boost * 19) +
              (waveNorm > 0.65 ? r + tickShift : 0)) %
            CIPHER_ALPHABET.length;
          const glyph = CIPHER_ALPHABET[charIdx];

          const colorPhase =
            (c / Math.max(cols, 1)) * 0.68 +
            (r / Math.max(rows, 1)) * 0.24 +
            time * 0.2;
          const alpha = Math.min(
            0.94,
            (0.18 + waveNorm * 0.3 + boost * 0.56) * edgeFade * readabilityDim,
          );

          if (alpha < 0.02) continue;

          ctx.fillStyle = mixGradientColor(colorPhase, alpha);
          ctx.fillText(glyph, x, y);
        }
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      if (cryptoTimerId) window.clearInterval(cryptoTimerId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};
