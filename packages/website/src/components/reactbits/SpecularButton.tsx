import React, { useRef } from 'react';

type SpecularVariant = 'primary' | 'emerald' | 'dark' | 'ghost';
type SpecularSize = 'sm' | 'md' | 'lg';

interface SpecularBaseProps {
  children: React.ReactNode;
  variant?: SpecularVariant;
  size?: SpecularSize;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  ariaExpanded?: boolean;
}

type SpecularAnchorProps = SpecularBaseProps & {
  href: string;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  type?: never;
};

type SpecularNativeButtonProps = SpecularBaseProps & {
  href?: never;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
};

export type SpecularButtonProps = SpecularAnchorProps | SpecularNativeButtonProps;

export const SpecularButton: React.FC<SpecularButtonProps> = (props) => {
  const {
    children,
    variant = 'primary',
    size = 'md',
    className = '',
    style,
    ariaLabel,
    ariaExpanded,
  } = props;

  const elRef = useRef<HTMLElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = elRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--spec-x', `${x}px`);
    el.style.setProperty('--spec-y', `${y}px`);
    el.style.setProperty('--spec-o', '1');
  };

  const handlePointerLeave = () => {
    const el = elRef.current;
    if (!el) return;
    el.style.setProperty('--spec-o', '0');
  };

  const classes = `specular-btn specular-btn-${variant} specular-btn-${size} ${className}`.trim();

  if (typeof props.href === 'string') {
    return (
      <a
        ref={elRef as React.RefObject<HTMLAnchorElement>}
        href={props.href}
        target={props.target}
        rel={props.rel}
        onClick={props.onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={classes}
        style={style}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={elRef as React.RefObject<HTMLButtonElement>}
      type={props.type ?? 'button'}
      disabled={props.disabled}
      onClick={props.onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={classes}
      style={style}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
    >
      {children}
    </button>
  );
};
