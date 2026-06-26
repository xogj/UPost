import { useState } from 'react';

const SIZES = { sm: 30, md: 38, lg: 44 };
const VARIANTS = {
  ghost: { background: 'transparent', color: 'var(--text-body)', border: '1px solid transparent' },
  solid: { background: 'var(--action-primary)', color: 'var(--text-inverse)', border: '1px solid var(--action-primary)' },
  outline: { background: 'var(--surface-card)', color: 'var(--text-body)', border: '1px solid var(--border-default)' },
};

export function IconButton({
  variant = 'ghost',
  size = 'md',
  label,
  disabled = false,
  onClick,
  children,
  style = {},
}) {
  const [hover, setHover] = useState(false);
  const dim = SIZES[size] || SIZES.md;
  const hoverBg = variant === 'solid' ? 'var(--action-primary-hover)' : 'var(--surface-sunken)';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: dim,
        height: dim,
        borderRadius: 'var(--radius-sm)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'background var(--duration-fast) var(--ease-standard)',
        ...(VARIANTS[variant] || VARIANTS.ghost),
        ...(hover && !disabled ? { background: hoverBg } : {}),
        ...style,
      }}
    >
      {children}
    </button>
  );
}
