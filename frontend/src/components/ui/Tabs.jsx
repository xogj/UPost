export function Tabs({ tabs = [], value, onChange, style = {} }) {
  // Left/Right arrows move between tabs (WAI-ARIA Tabs pattern).
  function onKeyDown(e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = tabs.indexOf(value);
    const next =
      e.key === 'ArrowRight'
        ? tabs[(i + 1) % tabs.length]
        : tabs[(i - 1 + tabs.length) % tabs.length];
    onChange && onChange(next);
  }

  return (
    <div
      role="tablist"
      onKeyDown={onKeyDown}
      style={{
        display: 'inline-flex',
        gap: 4,
        padding: 4,
        background: 'var(--surface-sunken)',
        borderRadius: 'var(--radius-md)',
        fontFamily: 'var(--font-sans)',
        ...style,
      }}
    >
      {tabs.map((t) => {
        const active = t === value;
        return (
          <button
            key={t}
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange && onChange(t)}
            style={{
              border: 'none',
              cursor: 'pointer',
              padding: '8px 16px',
              borderRadius: 'var(--radius-sm)',
              background: active ? 'var(--surface-card)' : 'transparent',
              color: active ? 'var(--text-strong)' : 'var(--text-muted)',
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              fontWeight: 600,
              boxShadow: active ? 'var(--shadow-xs)' : 'none',
              transition: 'all var(--duration-fast) var(--ease-standard)',
            }}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}
