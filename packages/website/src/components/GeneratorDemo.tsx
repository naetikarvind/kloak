import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, Copy, Check, ShieldAlert, KeyRound, Sliders } from 'lucide-react';
import {
  VariableProximity,
  TextPressure,
  DecryptedText,
  BorderBeam,
  SpecularButton,
  useGsapSectionReveal,
} from './reactbits';

const PASSPHRASE_WORDS = [
  'alpha', 'beacon', 'cipher', 'delta', 'echo', 'falcon', 'granite', 'harbor',
  'indigo', 'jasper', 'kestrel', 'lantern', 'meadow', 'nebula', 'obsidian', 'phantom',
  'quartz', 'raven', 'summit', 'timber', 'umbra', 'vertex', 'warden', 'zenith',
  'atlas', 'bridge', 'cobalt', 'drift', 'ember', 'frost', 'glacier', 'horizon',
  'ion', 'jungle', 'kinetic', 'lumen', 'matrix', 'nexus', 'orbit', 'prism',
  'quest', 'ripple', 'shield', 'tundra', 'vector', 'whisper', 'xray', 'yonder',
];

function secureRandomInt(max: number): number {
  const array = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let val = 0;
  do {
    crypto.getRandomValues(array);
    val = array[0];
  } while (val >= limit);
  return val % max;
}

export const GeneratorDemo: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useGsapSectionReveal(sectionRef);

  const [mode, setMode] = useState<'password' | 'passphrase'>('password');
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);

  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState('-');
  const [capitalize, setCapitalize] = useState(true);
  const [includeNumber, setIncludeNumber] = useState(true);

  const [generated, setGenerated] = useState('');
  const [genTick, setGenTick] = useState(0);
  const [copied, setCopied] = useState(false);

  const generate = useCallback(() => {
    if (mode === 'password') {
      let charset = '';
      if (lower) charset += 'abcdefghijkmnopqrstuvwxyz';
      if (upper) charset += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      if (numbers) charset += '23456789';
      if (symbols) charset += '!@#$%^&*()-_=+[]{}:?';
      if (!charset) charset = 'abcdefghijkmnopqrstuvwxyz';

      let result = '';
      for (let i = 0; i < length; i++) {
        result += charset[secureRandomInt(charset.length)];
      }
      setGenerated(result);
    } else {
      const words: string[] = [];
      for (let i = 0; i < wordCount; i++) {
        let word = PASSPHRASE_WORDS[secureRandomInt(PASSPHRASE_WORDS.length)];
        if (capitalize) {
          word = word.charAt(0).toUpperCase() + word.slice(1);
        }
        words.push(word);
      }
      if (includeNumber) {
        const idx = secureRandomInt(words.length);
        words[idx] = `${words[idx]}${secureRandomInt(99) + 1}`;
      }
      setGenerated(words.join(separator));
    }
    setGenTick((t) => t + 1);
  }, [mode, length, upper, lower, numbers, symbols, wordCount, separator, capitalize, includeNumber]);

  useEffect(() => {
    generate();
  }, [generate]);

  const calculateEntropy = (): number => {
    if (mode === 'password') {
      let pool = 0;
      if (lower) pool += 26;
      if (upper) pool += 26;
      if (numbers) pool += 10;
      if (symbols) pool += 22;
      if (pool === 0) pool = 26;
      return Math.round(length * Math.log2(pool));
    }
    return Math.round(wordCount * Math.log2(PASSPHRASE_WORDS.length) + (includeNumber ? 7 : 0));
  };

  const entropy = calculateEntropy();
  const strength =
    entropy >= 95
      ? { label: 'Cryptographically Unbreakable', color: '#10b981', pct: '100%' }
      : entropy >= 65
        ? { label: 'Strong Hardware Standard', color: '#3b82f6', pct: '76%' }
        : { label: 'Moderate', color: '#f59e0b', pct: '48%' };

  const handleCopy = () => {
    navigator.clipboard?.writeText(generated).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="generator"
      ref={sectionRef}
      style={{
        padding: '72px 0',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div className="container" style={{ maxWidth: '940px' }}>
        <div data-reveal style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div className="badge-pill" style={{ marginBottom: '14px' }}>
            <Sliders size={13} color="#a78bfa" />
            <span>Cryptographic CSPRNG Playground</span>
          </div>
          <h2
            style={{
              fontSize: 'clamp(28px, 4vw, 44px)',
              letterSpacing: '-0.03em',
              color: '#ffffff',
              marginBottom: '12px',
            }}
          >
            <VariableProximity
              label="Generate Secrets With True CSPRNG Entropy"
              containerRef={sectionRef}
              fromWeight={600}
              toWeight={900}
              accentWords={['CSPRNG', 'Entropy']}
              accentColor="#a78bfa"
            />
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '15.5px', maxWidth: '640px', margin: '0 auto' }}>
            <TextPressure
              text="Test Kloak’s rejection-sampled WebCrypto engine right here in your browser — every character decrypts locally in volatile memory."
              baseWeight={410}
              maxWeight={800}
            />
          </p>
        </div>

        <div data-reveal className="bezel-outer" style={{ position: 'relative' }}>
          <BorderBeam colorFrom="#7c5cff" colorTo="#10b981" durationSec={9} />
          <div className="bezel-inner" style={{ padding: 'clamp(22px, 3.5vw, 34px)' }}>
            {/* Top Switch Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
                marginBottom: '22px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  padding: '4px',
                  borderRadius: '14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  gap: '4px',
                }}
              >
                {(['password', 'passphrase'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '10px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 650,
                      textTransform: 'capitalize',
                      background: mode === m ? 'linear-gradient(135deg, #7c5cff, #3b82f6)' : 'transparent',
                      color: mode === m ? '#ffffff' : 'var(--text-muted)',
                      transition: 'all 0.22s var(--ease-spring)',
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="font-mono" style={{ fontSize: '12.5px', color: strength.color, fontWeight: 700 }}>
                {entropy} bits entropy • {strength.label}
              </div>
            </div>

            {/* Output Box */}
            <div
              style={{
                background: '#04060c',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '16px',
                padding: '20px 22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                marginBottom: '16px',
              }}
            >
              <div
                className="font-mono"
                style={{
                  fontSize: 'clamp(16px, 2.2vw, 22px)',
                  fontWeight: 650,
                  wordBreak: 'break-all',
                  letterSpacing: '0.04em',
                  lineHeight: 1.45,
                  flex: 1,
                }}
              >
                <DecryptedText
                  text={generated}
                  triggerKey={genTick}
                  speed={22}
                  sequential={true}
                  animateOn="both"
                  characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+"
                  renderChar={(ch, isRevealed, idx) => {
                    if (!isRevealed) {
                      return (
                        <span
                          key={idx}
                          style={{
                            color: '#a78bfa',
                            textShadow: '0 0 10px rgba(124, 92, 255, 0.72)',
                          }}
                        >
                          {ch}
                        </span>
                      );
                    }
                    const isDigit = /\d/.test(ch);
                    const isSym = /[^a-zA-Z0-9]/.test(ch);
                    const isUpper = /[A-Z]/.test(ch);
                    return (
                      <span
                        key={idx}
                        style={{
                          color: isSym ? '#fb923c' : isDigit ? '#2dd4bf' : isUpper ? '#c4b5fd' : '#f8fafc',
                        }}
                      >
                        {ch}
                      </span>
                    );
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <SpecularButton
                  type="button"
                  onClick={generate}
                  variant="dark"
                  size="sm"
                  ariaLabel="Regenerate secret"
                  style={{
                    width: '42px',
                    height: '42px',
                    padding: 0,
                    borderRadius: '12px',
                  }}
                >
                  <RefreshCw
                    size={17}
                    style={{
                      transform: `rotate(${genTick * 180}deg)`,
                      transition: 'transform 0.48s var(--ease-spring)',
                    }}
                  />
                </SpecularButton>
                <SpecularButton
                  type="button"
                  onClick={handleCopy}
                  variant="primary"
                  size="sm"
                  style={{ height: '42px', padding: '0 18px', fontSize: '13.5px' }}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </SpecularButton>
              </div>
            </div>

            {/* Strength Meter */}
            <div
              style={{
                height: '5px',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.06)',
                overflow: 'hidden',
                marginBottom: '24px',
              }}
            >
              <div
                style={{
                  width: strength.pct,
                  height: '100%',
                  background: strength.color,
                  borderRadius: '9999px',
                  transition: 'width 0.35s var(--ease-spring), background 0.25s ease',
                }}
              />
            </div>

            {/* Controls */}
            {mode === 'password' ? (
              <div key="pw-controls" className="kloak-vault-swap" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>
                    Password Length: <strong className="font-mono" style={{ color: '#a78bfa' }}>{length}</strong>
                  </span>
                  <input
                    type="range"
                    min={8}
                    max={48}
                    value={length}
                    onChange={(e) => setLength(Number(e.target.value))}
                    style={{ flex: 1, maxWidth: '340px', accentColor: '#7c5cff' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                  {[
                    { label: 'Uppercase (A-Z)', checked: upper, toggle: () => setUpper((v) => !v) },
                    { label: 'Lowercase (a-z)', checked: lower, toggle: () => setLower((v) => !v) },
                    { label: 'Numbers (2-9)', checked: numbers, toggle: () => setNumbers((v) => !v) },
                    { label: 'Symbols (!@#$)', checked: symbols, toggle: () => setSymbols((v) => !v) },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={opt.toggle}
                      style={{
                        padding: '11px 14px',
                        borderRadius: '12px',
                        border: '1px solid',
                        borderColor: opt.checked ? 'rgba(124, 92, 255, 0.45)' : 'rgba(255, 255, 255, 0.08)',
                        background: opt.checked ? 'rgba(124, 92, 255, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                        color: opt.checked ? '#ffffff' : 'var(--text-muted)',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{opt.label}</span>
                      <span
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: opt.checked ? '#10b981' : 'rgba(255,255,255,0.16)',
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div key="pp-controls" className="kloak-vault-swap" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>
                    Words: <strong className="font-mono" style={{ color: '#a78bfa' }}>{wordCount}</strong>
                  </span>
                  <input
                    type="range"
                    min={3}
                    max={10}
                    value={wordCount}
                    onChange={(e) => setWordCount(Number(e.target.value))}
                    style={{ flex: 1, maxWidth: '340px', accentColor: '#7c5cff' }}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Separator:</span>
                  {['-', '.', '_', ' '].map((sep) => (
                    <button
                      key={sep}
                      type="button"
                      onClick={() => setSeparator(sep)}
                      className="font-mono"
                      style={{
                        padding: '7px 14px',
                        borderRadius: '10px',
                        border: '1px solid',
                        borderColor: separator === sep ? '#7c5cff' : 'rgba(255, 255, 255, 0.1)',
                        background: separator === sep ? 'rgba(124, 92, 255, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                        color: '#ffffff',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}
                    >
                      {sep === ' ' ? 'Space' : sep}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setCapitalize((v) => !v)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      background: capitalize ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                      color: capitalize ? '#6ee7b7' : 'var(--text-muted)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Capitalize Words
                  </button>

                  <button
                    type="button"
                    onClick={() => setIncludeNumber((v) => !v)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      background: includeNumber ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                      color: includeNumber ? '#6ee7b7' : 'var(--text-muted)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Append Number
                  </button>
                </div>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid rgba(255, 255, 255, 0.07)',
                fontSize: '12px',
                color: 'var(--text-dim)',
              }}
            >
              <KeyRound size={13} color="#34d399" />
              <span>Uses hardware <code className="font-mono" style={{ color: '#6ee7b7' }}>crypto.getRandomValues()</code> with modulo-bias elimination.</span>
              <span className="hide-mobile" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <ShieldAlert size={13} color="#a78bfa" />
                Zero history logging
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
