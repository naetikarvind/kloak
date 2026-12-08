import React, { useState, useEffect, useRef, useCallback } from 'react';

export interface DecryptedTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  text: string;
  speed?: number; // ms per frame (default: 45)
  maxIterations?: number; // how many cycles per character (default: 10)
  sequential?: boolean;
  revealDirection?: 'start' | 'end' | 'center';
  useOriginalCharsOnly?: boolean;
  characters?: string;
  className?: string;
  encryptedClassName?: string;
  animateOn?: 'mount' | 'hover' | 'both';
  triggerKey?: string | number;
  renderChar?: (char: string, isRevealed: boolean, index: number) => React.ReactNode;
}

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';

export const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  speed = 32,
  maxIterations = 10,
  sequential = true,
  revealDirection = 'start',
  useOriginalCharsOnly = false,
  characters = DEFAULT_CHARS,
  className = '',
  encryptedClassName = '',
  animateOn = 'mount',
  triggerKey,
  renderChar,
  ...props
}) => {
  const [displayText, setDisplayText] = useState<string>(text);
  const [revealedCount, setRevealedCount] = useState<number>(text.length);
  const [isScrambling, setIsScrambling] = useState<boolean>(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getNextChar = useCallback(
    (targetChar: string) => {
      if (targetChar === ' ') return ' ';
      if (useOriginalCharsOnly) {
        const available = text.replace(/ /g, '');
        return available[Math.floor(Math.random() * available.length)] || targetChar;
      }
      return characters[Math.floor(Math.random() * characters.length)];
    },
    [characters, text, useOriginalCharsOnly]
  );

  const triggerAnimation = useCallback(() => {
    // Accessibility check: respect prefers-reduced-motion
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayText(text);
      setRevealedCount(text.length);
      return;
    }

    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsScrambling(true);
    setRevealedCount(0);

    let currentIteration = 0;
    const totalIterations = sequential ? Math.max(8, text.length * 1.4) : maxIterations;

    intervalRef.current = setInterval(() => {
      currentIteration++;

      const progressThreshold = sequential
        ? Math.floor((currentIteration / totalIterations) * text.length)
        : Math.floor((currentIteration / maxIterations) * text.length);

      setRevealedCount(progressThreshold);

      setDisplayText(() => {
        return text
          .split('')
          .map((char, index) => {
            if (char === ' ') return ' ';

            if (revealDirection === 'start' && index < progressThreshold) {
              return char;
            } else if (revealDirection === 'end' && index >= text.length - progressThreshold) {
              return char;
            }
            return getNextChar(char);
          })
          .join('');
      });

      if (currentIteration >= totalIterations) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setDisplayText(text);
        setRevealedCount(text.length);
        setIsScrambling(false);
      }
    }, speed);
  }, [text, speed, maxIterations, sequential, revealDirection, getNextChar]);

  useEffect(() => {
    if (animateOn === 'mount' || animateOn === 'both') {
      triggerAnimation();
    } else {
      setDisplayText(text);
      setRevealedCount(text.length);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [text, triggerKey, animateOn, triggerAnimation]);

  const handleMouseEnter = () => {
    if (animateOn === 'hover' || animateOn === 'both') {
      triggerAnimation();
    }
  };

  return (
    <span
      className={`${className} ${isScrambling ? encryptedClassName : ''}`}
      onMouseEnter={handleMouseEnter}
      style={{ display: 'inline-block', fontVariantNumeric: 'tabular-nums' }}
      {...props}
    >
      {renderChar
        ? displayText.split('').map((ch, idx) => {
            const revealed =
              !isScrambling ||
              ch === ' ' ||
              (revealDirection === 'end'
                ? idx >= text.length - revealedCount
                : idx < revealedCount);
            return (
              <React.Fragment key={`${idx}-${revealed ? 'r' : 's'}`}>
                {renderChar(ch, revealed, idx)}
              </React.Fragment>
            );
          })
        : displayText}
    </span>
  );
};
