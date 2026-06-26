// Initials avatar with a deterministic brand-tinted background.
const TINTS = ['var(--blue-500)', 'var(--mint-600)', 'var(--coral-500)', 'var(--yellow-600)'];

function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function Avatar({ name = '', size = 34, style = {} }) {
  const tint = TINTS[(name || '').length % TINTS.length];
  return (
    <span
      role="img"
      aria-label={name || 'User'}
      style={{
        width: size,
        height: size,
        borderRadius: 'var(--radius-pill)',
        background: tint,
        color: 'var(--text-inverse)',
        fontSize: size * 0.4,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        fontFamily: 'var(--font-sans)',
        ...style,
      }}
    >
      {initials(name)}
    </span>
  );
}
