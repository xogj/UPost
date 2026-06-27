const TONES = {
  neutral: { bg: 'var(--ink-100)', fg: 'var(--ink-700)', dot: 'var(--ink-400)' },
  queued: { bg: 'var(--status-queued-soft)', fg: 'var(--blue-700)', dot: 'var(--status-queued)' },
  posting: { bg: 'var(--status-posting-soft)', fg: 'var(--mint-700)', dot: 'var(--status-posting)' },
  published: { bg: 'var(--status-posting-soft)', fg: 'var(--mint-700)', dot: 'var(--mint-600)' },
  review: { bg: 'var(--status-review-soft)', fg: 'var(--yellow-600)', dot: 'var(--status-review)' },
  alert: { bg: 'var(--status-alert-soft)', fg: 'var(--coral-700)', dot: 'var(--status-alert)' },
};

export function Badge({ tone = 'neutral', dot = false, children, style = {} }) {
  const t = TONES[tone] || TONES.neutral;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 24,
        padding: '0 10px',
        borderRadius: 'var(--radius-pill)',
        background: t.bg,
        color: t.fg,
        fontFamily: 'var(--font-sans)',
        fontSize: 12.5,
        fontWeight: 600,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {dot && <span style={{ width: 7, height: 7, borderRadius: 999, background: t.dot, flexShrink: 0 }} />}
      {children}
    </span>
  );
}
