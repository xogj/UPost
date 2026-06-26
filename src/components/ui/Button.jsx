import { useState } from 'react';

const SIZES = {
  sm: { padding: '0 12px', height: 34, fontSize: 14, gap: 6, borderRadius: 'var(--radius-sm)' },
  md: { padding: '0 16px', height: 42, fontSize: 15, gap: 8, borderRadius: 'var(--radius-md)' },
  lg: { padding: '0 22px', height: 50, fontSize: 16, gap: 9, borderRadius: 'var(--radius-md)' },
};

const VARIANTS = {
  primary: { background: 'var(--action-primary)', color: 'var(--action-primary-text)', border: '1px solid var(--action-primary)' },
  accent: { background: 'var(--action-accent)', color: 'var(--action-accent-text)', border: '1px solid var(--action-accent)' },
  secondary: { background: 'var(--surface-card)', color: 'var(--text-strong)', border: '1px solid var(--border-default)' },
  ghost: { background: 'transparent', color: 'var(--text-body)', border: '1px solid transparent' },
  danger: { background: 'var(--coral-500)', color: 'var(--text-inverse)', border: '1px solid var(--coral-500)' },
};

const HOVER_BG = {
  primary: 'var(--action-primary-hover)',
  accent: 'var(--action-accent-hover)',
  secondary: 'var(--surface-sunken)',
  ghost: 'var(--surface-sunken)',
  danger: 'var(--coral-600)',
};

export function Button({
  variant = 'primary',
  size = 'md',
  iconLeft = null,
  iconRight = null,
  fullWidth = false,
  disabled = false,
  type = 'button',
  children,
  style = {},
  ...rest
}) {
  const [hover, setHover] = useState(false);
  const s = SIZES[size] || SIZES.md;
  return (
    <button
      type={type}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s.gap,
        height: s.height,
        padding: s.padding,
        width: fullWidth ? '100%' : 'auto',
        fontFamily: 'var(--font-sans)',
        fontSize: s.fontSize,
        fontWeight: 600,
        lineHeight: 1,
        borderRadius: s.borderRadius,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition:
          'background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard)',
        transform: hover && !disabled ? 'translateY(-1px)' : 'none',
        ...(VARIANTS[variant] || VARIANTS.primary),
        ...(hover && !disabled ? { background: HOVER_BG[variant], borderColor: HOVER_BG[variant] } : {}),
        ...style,
      }}
      {...rest}
    >
      {iconLeft}
      {children}
      {iconRight}
    </button>
  );
}
