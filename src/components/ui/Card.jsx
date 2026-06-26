import { useState } from 'react';

const PADS = { none: 0, sm: 14, md: 20, lg: 24 };
const RADII = { md: 'var(--radius-md)', lg: 'var(--radius-lg)', xl: 'var(--radius-xl)' };

export function Card({
  interactive = false,
  padding = 'md',
  radius = 'lg',
  children,
  onClick,
  style = {},
}) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => interactive && setHover(true)}
      onMouseLeave={() => interactive && setHover(false)}
      style={{
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: RADII[radius] || RADII.lg,
        padding: PADS[padding] ?? PADS.md,
        boxShadow: hover ? 'var(--shadow-md)' : 'var(--shadow-sm)',
        transition:
          'box-shadow var(--duration-base) var(--ease-standard), transform var(--duration-base) var(--ease-standard)',
        transform: hover ? 'translateY(-2px)' : 'none',
        cursor: interactive ? 'pointer' : 'default',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
