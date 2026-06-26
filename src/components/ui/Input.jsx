import { useId, useState } from 'react';

export function Input({ label, iconLeft = null, error, help, disabled, id, style = {}, ...rest }) {
  const [focus, setFocus] = useState(false);
  const fallback = useId();
  const inputId = id || fallback;
  const msgId = `${inputId}-msg`;
  const borderColor = error
    ? 'var(--coral-500)'
    : focus
      ? 'var(--border-focus)'
      : 'var(--border-default)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontFamily: 'var(--font-sans)', ...style }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-strong)' }}>
          {label}
        </label>
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          height: 42,
          padding: '0 12px',
          background: disabled ? 'var(--surface-sunken)' : 'var(--surface-card)',
          border: `1px solid ${borderColor}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: focus ? 'var(--shadow-focus)' : 'none',
          transition: 'border-color var(--duration-fast), box-shadow var(--duration-fast)',
        }}
      >
        {iconLeft && <span style={{ display: 'inline-flex', color: 'var(--text-subtle)' }}>{iconLeft}</span>}
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || help ? msgId : undefined}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontFamily: 'var(--font-sans)',
            fontSize: 15,
            color: 'var(--text-strong)',
            minWidth: 0,
          }}
          {...rest}
        />
      </div>
      {(error || help) && (
        <span
          id={msgId}
          role={error ? 'alert' : undefined}
          style={{ fontSize: 12.5, color: error ? 'var(--coral-700)' : 'var(--text-muted)' }}
        >
          {error || help}
        </span>
      )}
    </div>
  );
}
